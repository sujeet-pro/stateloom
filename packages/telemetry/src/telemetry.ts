import type {
  ErrorContext,
  Listener,
  MiddlewareAPI,
  SetFn,
  TelemetryMiddleware,
  TelemetryOptions,
} from './types.js';

/** Resolve the best available high-resolution timer. */
function createTimer(): () => number {
  // SAFETY: globalThis is typed as `typeof globalThis` which lacks index signatures.
  // We cast to Record<string, unknown> to safely probe for `performance` without
  // depending on a specific global type (supports Node, browsers, and edge runtimes).
  const g = globalThis as Record<string, unknown>;
  // SAFETY: g['performance'] is `unknown`; we narrow to the structural shape we need.
  // The typeof check on `perf.now` below guards against environments where
  // performance exists but `now` is not a function.
  const perf = g['performance'] as { now?: () => number } | undefined;
  if (perf !== undefined && typeof perf.now === 'function') {
    const perfNow = perf.now.bind(perf);
    return () => perfNow();
  }
  return () => Date.now();
}

/**
 * Create a telemetry middleware for tracking state changes, errors, and subscriptions.
 *
 * Telemetry is observational — it never blocks or modifies state updates.
 * All user callbacks are wrapped in try/catch to ensure the application
 * is never affected by telemetry errors. Errors from callbacks are
 * forwarded to `onError`; if `onError` itself throws, the error is swallowed.
 *
 * @typeParam T - The store state type.
 * @param options - Telemetry configuration with optional callbacks and filter.
 * @returns A middleware instance with enable/disable controls.
 *
 * @example
 * ```typescript
 * import { telemetry } from '@stateloom/telemetry';
 * import { createStore } from '@stateloom/store';
 *
 * const t = telemetry<{ count: number }>({
 *   onStateChange: (meta) => {
 *     console.log(`State changed in ${meta.durationMs}ms`);
 *   },
 *   onError: (ctx) => console.error(ctx.error),
 * });
 *
 * const store = createStore(
 *   (set) => ({ count: 0 }),
 *   { middleware: [t] },
 * );
 * ```
 *
 * @example Filtering state changes
 * ```typescript
 * const t = telemetry<{ count: number; name: string }>({
 *   filter: (prev, next) => prev.count !== next.count,
 *   onStateChange: (meta) => console.log('Count changed'),
 * });
 * ```
 *
 * @remarks
 * - `changeCount` increments for every state change, regardless of the `filter` result.
 * - `totalSubscriptions` is monotonically increasing because `Middleware<T>` has no
 *   `onUnsubscribe` hook. This is a documented limitation.
 * - When disabled via `setEnabled(false)`, `next()` is always called, but no
 *   telemetry callbacks fire. Counters still increment.
 * - `onStateChange` fires after `next(partial)`, so `metadata.nextState` reflects
 *   the committed state.
 */
export function telemetry<T>(options?: TelemetryOptions<T>): TelemetryMiddleware<T> {
  const now = createTimer();

  const onStateChange = options?.onStateChange;
  const onInit = options?.onInit;
  const onSubscribeCb = options?.onSubscribe;
  const onError = options?.onError;
  const filter = options?.filter;

  let enabled = true;
  let changeCount = 0;
  let totalSubscriptions = 0;

  /** Safely invoke onError, swallowing any error it throws. */
  function safeOnError(context: ErrorContext<T>): void {
    if (onError === undefined) return;
    try {
      onError(context);
    } catch {
      // onError itself threw — swallow to protect the app
    }
  }

  return {
    name: 'telemetry',

    init(api: MiddlewareAPI<T>): void {
      if (!enabled || onInit === undefined) return;

      try {
        onInit(api.getState(), {
          name: 'telemetry',
          timestamp: new Date().toISOString(),
        });
      } catch (error: unknown) {
        safeOnError({ error, source: 'onInit', state: api.getState() });
      }
    },

    onSet(api: MiddlewareAPI<T>, next: SetFn<T>, partial: Partial<T>): void {
      const startTime = now();
      const prevState = api.getState();

      next(partial);

      changeCount += 1;

      if (!enabled || onStateChange === undefined) return;

      const nextState = api.getState();

      // Apply filter if provided
      if (filter !== undefined) {
        let shouldFire: boolean;
        try {
          shouldFire = filter(prevState, nextState, partial);
        } catch (error: unknown) {
          safeOnError({ error, source: 'filter', state: nextState });
          return;
        }
        if (!shouldFire) return;
      }

      const endTime = now();

      try {
        onStateChange({
          name: 'telemetry',
          prevState,
          nextState,
          partial,
          timestamp: new Date().toISOString(),
          durationMs: endTime - startTime,
          changeCount,
        });
      } catch (error: unknown) {
        safeOnError({ error, source: 'onStateChange', state: nextState });
      }
    },

    onSubscribe(_api: MiddlewareAPI<T>, listener: Listener<T>): Listener<T> {
      totalSubscriptions += 1;

      if (enabled && onSubscribeCb !== undefined) {
        try {
          onSubscribeCb({
            name: 'telemetry',
            totalSubscriptions,
            timestamp: new Date().toISOString(),
          });
        } catch (error: unknown) {
          safeOnError({ error, source: 'onSubscribe', state: undefined });
        }
      }

      return listener;
    },

    onDestroy(): void {
      changeCount = 0;
      totalSubscriptions = 0;
    },

    setEnabled(value: boolean): void {
      enabled = value;
    },

    isEnabled(): boolean {
      return enabled;
    },
  };
}
