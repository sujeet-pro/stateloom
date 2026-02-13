import type {
  LoggerMiddleware,
  LoggerOptions,
  LoggerInterface,
  MiddlewareAPI,
  SetFn,
} from './types.js';
import { deriveActionName } from './utils.js';

/** Format a timestamp as HH:MM:SS.mmm. */
function formatTime(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  const s = String(date.getSeconds()).padStart(2, '0');
  const ms = String(date.getMilliseconds()).padStart(3, '0');
  return `${h}:${m}:${s}.${ms}`;
}

/** Compute a shallow diff of changed keys between prev and next state. */
function shallowDiff(
  prev: Record<string, unknown>,
  next: Record<string, unknown>,
): Record<string, { prev: unknown; next: unknown }> {
  const diff: Record<string, { prev: unknown; next: unknown }> = {};
  const allKeys = new Set([...Object.keys(prev), ...Object.keys(next)]);
  for (const key of allKeys) {
    if (prev[key] !== next[key]) {
      diff[key] = { prev: prev[key], next: next[key] };
    }
  }
  return diff;
}

/**
 * Create a console logging middleware for stores.
 *
 * Logs state transitions in grouped console output with timestamps,
 * action names, and optional shallow diffs. Useful for development
 * debugging without the Redux DevTools Extension.
 *
 * @typeParam T - The store state type.
 * @param options - Configuration options.
 * @returns A middleware instance that logs state changes to the console.
 *
 * @example
 * ```typescript
 * import { logger } from '@stateloom/devtools';
 * import { createStore } from '@stateloom/store';
 *
 * const l = logger<{ count: number }>({ name: 'Counter', diff: true });
 * const store = createStore(
 *   (set) => ({ count: 0, inc: () => set((s) => ({ count: s.count + 1 })) }),
 *   { middleware: [l] },
 * );
 *
 * store.getState().inc();
 * // Console output:
 * //   ▸ action @ 12:34:56.789 set:count
 * //     prev state { count: 0 }
 * //     action     set:count
 * //     next state { count: 1 }
 * //     diff       { count: { prev: 0, next: 1 } }
 * ```
 *
 * @remarks
 * - Uses `console.groupCollapsed` by default for clean output. Set
 *   `collapsed: false` to use `console.group` instead.
 * - The `logger` option accepts any object with `log`, `group`,
 *   `groupCollapsed`, and `groupEnd` methods — useful for testing.
 * - When `enabled` is `false`, the middleware becomes a pass-through
 *   that simply calls `next(partial)` with zero overhead.
 */
export function logger<T>(options?: LoggerOptions): LoggerMiddleware<T> {
  const name = options?.name ?? 'StateLoom';
  const collapsed = options?.collapsed ?? true;
  const showDiff = options?.diff ?? false;
  const enabled = options?.enabled ?? true;
  const log: LoggerInterface = options?.logger ?? console;
  const actionNameFn = options?.actionName;

  return {
    name: 'logger',

    onSet(api: MiddlewareAPI<T>, next: SetFn<T>, partial: Partial<T>): void {
      if (!enabled) {
        next(partial);
        return;
      }

      const prevState = api.getState();
      // SAFETY: Partial<T> is a subset of Record<string, unknown> for object-typed T.
      // The store enforces T extends object, so this cast is sound.
      const actionLabel =
        actionNameFn !== undefined
          ? actionNameFn(partial as Record<string, unknown>)
          : deriveActionName(partial as Record<string, unknown>);
      const timestamp = formatTime(new Date());

      if (collapsed) {
        log.groupCollapsed(`▸ ${name} @ ${timestamp} ${actionLabel}`);
      } else {
        log.group(`▸ ${name} @ ${timestamp} ${actionLabel}`);
      }

      log.log('prev state', prevState);
      log.log('action    ', actionLabel);

      next(partial);

      const nextState = api.getState();
      log.log('next state', nextState);

      if (showDiff) {
        // SAFETY: Store state T is always an object type (enforced by createStore).
        // shallowDiff needs Record<string, unknown> for Object.keys iteration.
        log.log(
          'diff      ',
          shallowDiff(prevState as Record<string, unknown>, nextState as Record<string, unknown>),
        );
      }

      log.groupEnd();
    },
  };
}
