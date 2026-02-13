import { signal } from '@stateloom/core';
import type { ReadonlySignal } from '@stateloom/core';
import type { HistoryMiddleware, HistoryOptions, MiddlewareAPI, SetFn } from './types.js';

/** Default maximum number of undo snapshots. */
const DEFAULT_MAX_DEPTH = 100;

/**
 * Create a snapshot-based undo/redo middleware for stores.
 *
 * Records a full state snapshot before each `setState` call. Provides
 * `undo()` and `redo()` methods plus reactive `canUndo`/`canRedo` signals.
 * Pass the returned object directly in a store's middleware array.
 *
 * @typeParam T - The store state type.
 * @param options - Configuration options.
 * @returns A middleware instance with undo/redo controls.
 *
 * @example
 * ```typescript
 * import { history } from '@stateloom/history';
 * import { createStore } from '@stateloom/store';
 *
 * const h = history<{ count: number; inc: () => void }>({ maxDepth: 50 });
 * const store = createStore(
 *   (set) => ({
 *     count: 0,
 *     inc: () => set((s) => ({ count: s.count + 1 })),
 *   }),
 *   { middleware: [h] },
 * );
 *
 * store.getState().inc(); // count -> 1
 * h.undo();              // count -> 0
 * h.redo();              // count -> 1
 * h.canUndo.get();       // true
 * h.canRedo.get();       // false
 * ```
 *
 * @remarks
 * - Snapshots are full state objects. Natural structural sharing occurs for
 *   unchanged nested values since `Object.assign` preserves references.
 * - During undo/redo, the state change goes through the full middleware chain.
 *   An internal guard prevents history from re-recording its own operations,
 *   while other middleware (devtools, persist) still sees the change.
 * - New state changes after an undo clear the redo stack.
 * - When `maxDepth` is exceeded, the oldest snapshots are discarded.
 */
export function history<T>(options?: HistoryOptions): HistoryMiddleware<T> {
  const maxDepth = options?.maxDepth ?? DEFAULT_MAX_DEPTH;

  const past: T[] = [];
  const future: T[] = [];

  const canUndoSignal = signal(false);
  const canRedoSignal = signal(false);

  let isTimeTraveling = false;
  let api: MiddlewareAPI<T> | undefined;

  /** Sync reactive signals with current stack sizes. */
  function updateSignals(): void {
    canUndoSignal.set(past.length > 0);
    canRedoSignal.set(future.length > 0);
  }

  function undo(): void {
    if (api === undefined || past.length === 0) return;

    const current = api.getState();
    // SAFETY: past.length > 0 is checked above, so pop() cannot return undefined.
    const previous = past.pop() as T;
    future.push(current);

    isTimeTraveling = true;
    try {
      api.setState(() => previous);
    } finally {
      isTimeTraveling = false;
    }

    updateSignals();
  }

  function redo(): void {
    if (api === undefined || future.length === 0) return;

    const current = api.getState();
    // SAFETY: future.length > 0 is checked above, so pop() cannot return undefined.
    const next = future.pop() as T;
    past.push(current);

    isTimeTraveling = true;
    try {
      api.setState(() => next);
    } finally {
      isTimeTraveling = false;
    }

    updateSignals();
  }

  function clear(): void {
    past.length = 0;
    future.length = 0;
    updateSignals();
  }

  return {
    name: 'history',

    init(middlewareApi: MiddlewareAPI<T>): void {
      api = middlewareApi;
    },

    onSet(middlewareApi: MiddlewareAPI<T>, next: SetFn<T>, partial: Partial<T>): void {
      if (!isTimeTraveling) {
        past.push(middlewareApi.getState());

        if (past.length > maxDepth) {
          past.splice(0, past.length - maxDepth);
        }

        future.length = 0;
      }

      next(partial);

      if (!isTimeTraveling) {
        updateSignals();
      }
    },

    onDestroy(): void {
      clear();
      api = undefined;
    },

    undo,
    redo,
    clear,
    // SAFETY: Signal<boolean> extends ReadonlySignal<boolean> — this narrows the public API
    // to prevent consumers from calling .set() on the history signals.
    canUndo: canUndoSignal as ReadonlySignal<boolean>,
    canRedo: canRedoSignal as ReadonlySignal<boolean>,
  };
}
