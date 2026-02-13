import type {
  DevtoolsMiddleware,
  DevtoolsOptions,
  DevtoolsConnection,
  DevtoolsMessage,
  ReduxDevtoolsExtension,
  MiddlewareAPI,
  SetFn,
} from './types.js';
import { InspectEventType } from './types.js';
import { deriveActionName } from './utils.js';
import { emitInspectEvent } from './inspect.js';

/** Safely access the Redux DevTools Extension global. */
function getExtension(): ReduxDevtoolsExtension | undefined {
  // SAFETY: globalThis is an object with arbitrary keys at runtime; typed as Record to access dynamic property.
  const g = globalThis as Record<string, unknown>;
  const ext = g['__REDUX_DEVTOOLS_EXTENSION__'];
  if (ext === undefined || ext === null) return undefined;
  // SAFETY: The Redux DevTools Extension installs this global with the ReduxDevtoolsExtension shape.
  // We validate presence above; the shape is guaranteed by the extension protocol.
  return ext as ReduxDevtoolsExtension;
}

/**
 * Create a Redux DevTools Extension bridge middleware for stores.
 *
 * Connects to the Redux DevTools Extension (if available) and sends
 * state updates as actions. Supports time-travel debugging with
 * `JUMP_TO_STATE`, `RESET`, `COMMIT`, `ROLLBACK`, and `IMPORT_STATE`.
 *
 * @typeParam T - The store state type.
 * @param options - Configuration options.
 * @returns A middleware instance that bridges to Redux DevTools.
 *
 * @example
 * ```typescript
 * import { devtools } from '@stateloom/devtools';
 * import { createStore } from '@stateloom/store';
 *
 * const dt = devtools<{ count: number }>({ name: 'CounterStore' });
 * const store = createStore(
 *   (set) => ({ count: 0, inc: () => set((s) => ({ count: s.count + 1 })) }),
 *   { middleware: [dt] },
 * );
 * ```
 *
 * @remarks
 * - Gracefully degrades to a no-op when `window.__REDUX_DEVTOOLS_EXTENSION__`
 *   is unavailable (SSR-safe via `typeof window` check).
 * - During time-travel operations (e.g., `JUMP_TO_STATE`), the `isTimeTraveling`
 *   guard prevents the state change from being re-sent to the extension.
 * - Set `enabled: false` to completely disable the middleware (useful for
 *   production builds).
 */
export function devtools<T>(options?: DevtoolsOptions): DevtoolsMiddleware<T> {
  const storeName = options?.name ?? 'StateLoom Store';
  const enabled = options?.enabled ?? true;
  const actionNameFn = options?.actionName;

  let connection: DevtoolsConnection | undefined;
  let unsubFromExtension: (() => void) | undefined;
  let isTimeTraveling = false;
  let api: MiddlewareAPI<T> | undefined;

  /**
   * Handle messages from the Redux DevTools Extension.
   *
   * Dispatches on `payload.type` for time-travel, reset, commit,
   * rollback, and import operations.
   */
  function handleMessage(message: DevtoolsMessage): void {
    if (api === undefined) return;
    if (message.type !== 'DISPATCH') return;

    const { payload } = message;

    switch (payload.type) {
      case 'JUMP_TO_STATE':
      case 'JUMP_TO_ACTION': {
        const raw = message.state ?? payload.state;
        if (raw === undefined) return;
        try {
          // SAFETY: JSON.parse returns unknown at runtime; the extension serialized T,
          // so the parsed value structurally matches T. Invalid data is caught below.
          const parsed = JSON.parse(raw) as T;
          isTimeTraveling = true;
          try {
            api.setState(() => parsed);
          } finally {
            isTimeTraveling = false;
          }
        } catch {
          // Malformed state — ignore silently.
        }
        break;
      }

      case 'RESET': {
        const initial = api.getInitialState();
        isTimeTraveling = true;
        try {
          api.setState(() => initial);
        } finally {
          isTimeTraveling = false;
        }
        connection?.init(initial);
        break;
      }

      case 'COMMIT': {
        connection?.init(api.getState());
        break;
      }

      case 'ROLLBACK': {
        const raw = message.state ?? payload.state;
        if (raw === undefined) return;
        try {
          // SAFETY: JSON.parse returns unknown at runtime; the extension serialized T,
          // so the parsed value structurally matches T. Invalid data is caught below.
          const parsed = JSON.parse(raw) as T;
          isTimeTraveling = true;
          try {
            api.setState(() => parsed);
          } finally {
            isTimeTraveling = false;
          }
          connection?.init(parsed);
        } catch {
          // Malformed state — ignore silently.
        }
        break;
      }

      case 'IMPORT_STATE': {
        const nextLiftedState = payload.nextLiftedState;
        if (nextLiftedState === undefined) return;
        const { computedStates } = nextLiftedState;
        const lastState = computedStates[computedStates.length - 1]?.state;
        if (lastState === undefined) return;
        isTimeTraveling = true;
        try {
          // SAFETY: computedStates[].state is typed as unknown in the DevtoolsMessage interface.
          // The extension stores the full state object, so it structurally matches Partial<T>.
          api.setState(() => lastState as Partial<T>);
        } finally {
          isTimeTraveling = false;
        }
        break;
      }

      default:
        break;
    }
  }

  return {
    name: 'devtools',

    init(middlewareApi: MiddlewareAPI<T>): void {
      api = middlewareApi;

      if (!enabled) return;

      const ext = getExtension();
      if (ext === undefined) return;

      connection = ext.connect({ name: storeName });
      connection.init(api.getState());

      emitInspectEvent({
        type: InspectEventType.INIT,
        storeName,
        state: api.getState(),
        timestamp: Date.now(),
      });

      const result = connection.subscribe(handleMessage);
      if (typeof result === 'function') {
        unsubFromExtension = result;
      } else {
        const sub = result;
        unsubFromExtension = () => {
          sub.unsubscribe();
        };
      }
    },

    onSet(middlewareApi: MiddlewareAPI<T>, next: SetFn<T>, partial: Partial<T>): void {
      const prevState = middlewareApi.getState();

      next(partial);

      if (!enabled || isTimeTraveling) return;

      const nextState = middlewareApi.getState();
      // SAFETY: Partial<T> is a subset of Record<string, unknown> for object-typed T.
      // The store enforces T extends object, so this cast is sound.
      const actionLabel =
        actionNameFn !== undefined
          ? actionNameFn(partial as Record<string, unknown>)
          : deriveActionName(partial as Record<string, unknown>);

      connection?.send({ type: actionLabel }, nextState);

      emitInspectEvent({
        type: InspectEventType.SET,
        storeName,
        action: actionLabel,
        state: nextState,
        prevState,
        timestamp: Date.now(),
      });
    },

    onDestroy(): void {
      unsubFromExtension?.();
      connection = undefined;
      unsubFromExtension = undefined;

      if (enabled) {
        emitInspectEvent({
          type: InspectEventType.DESTROY,
          storeName,
          state: api?.getState(),
          timestamp: Date.now(),
        });
      }

      api = undefined;
    },
  };
}
