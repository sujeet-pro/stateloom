import type { ReadonlySignal } from '@stateloom/core';

// ---------------------------------------------------------------------------
// Local structural declarations matching @stateloom/store types.
// No runtime dependency on store — these are structurally compatible.
// ---------------------------------------------------------------------------

/**
 * Internal set function used within the middleware chain.
 *
 * Unlike the public `SetStateFn`, this always receives a resolved
 * `Partial<T>` — updater functions are resolved before entering the chain.
 *
 * @typeParam T - The store state type.
 */
export type SetFn<T> = (partial: Partial<T>) => void;

/**
 * Public set function supporting partial objects and updater functions.
 *
 * @typeParam T - The store state type.
 */
type SetStateFn<T> = (partial: Partial<T> | ((state: T) => Partial<T>)) => void;

/**
 * Listener callback for store state changes.
 *
 * @typeParam T - The store state type.
 */
type Listener<T> = (state: T, prevState: T) => void;

/**
 * API surface exposed to middleware hooks.
 *
 * Structurally matches `MiddlewareAPI<T>` from `@stateloom/store`.
 *
 * @typeParam T - The store state type.
 */
export type MiddlewareAPI<T> = {
  /** Read the current store state. */
  getState(): T;

  /** Update the store state via the full middleware chain. */
  setState: SetStateFn<T>;

  /** Read the original state returned by the creator function. */
  getInitialState(): T;

  /** Subscribe to state changes. */
  subscribe(listener: Listener<T>): () => void;
};

// ---------------------------------------------------------------------------
// Public API types
// ---------------------------------------------------------------------------

/**
 * Configuration options for the history middleware.
 *
 * @example
 * ```typescript
 * import { history } from '@stateloom/history';
 *
 * const h = history({ maxDepth: 50 });
 * ```
 */
export type HistoryOptions = {
  /**
   * Maximum number of undo snapshots to retain.
   *
   * When exceeded, the oldest snapshots are discarded (FIFO).
   *
   * @defaultValue 100
   */
  readonly maxDepth?: number;
};

/**
 * History middleware instance with undo/redo controls.
 *
 * Structurally compatible with `Middleware<T>` from `@stateloom/store`,
 * so it can be passed directly in a store's `middleware` array. Also
 * provides additional methods and reactive signals for controlling history.
 *
 * @typeParam T - The store state type.
 *
 * @example
 * ```typescript
 * import { history } from '@stateloom/history';
 * import type { HistoryMiddleware } from '@stateloom/history';
 * import { createStore } from '@stateloom/store';
 *
 * interface AppState { count: number }
 *
 * const h: HistoryMiddleware<AppState> = history<AppState>();
 * const store = createStore(
 *   (set) => ({ count: 0 }),
 *   { middleware: [h] },
 * );
 *
 * store.setState({ count: 5 });
 * h.undo();              // count -> 0
 * h.canRedo.get();       // true
 * ```
 */
export type HistoryMiddleware<T> = {
  /** Unique name identifying this middleware (`"history"`). */
  readonly name: string;

  /**
   * Called once after the store is fully initialized.
   *
   * @param api - The store API for reading/writing state.
   */
  readonly init: (api: MiddlewareAPI<T>) => void;

  /**
   * Intercept a state update to record a snapshot before the change.
   *
   * @param api - The store API for reading state.
   * @param next - Pass control to the next middleware or the raw set.
   * @param partial - The resolved partial state being applied.
   */
  readonly onSet: (api: MiddlewareAPI<T>, next: SetFn<T>, partial: Partial<T>) => void;

  /**
   * Called when the store is destroyed. Clears all history.
   *
   * @param api - The store API.
   */
  readonly onDestroy: (api: MiddlewareAPI<T>) => void;

  /**
   * Revert to the previous state snapshot.
   *
   * Pushes the current state onto the redo stack, pops the most recent
   * snapshot from the undo stack, and restores it via `api.setState()`.
   * No-op if nothing to undo or if the middleware is not attached.
   */
  undo(): void;

  /**
   * Re-apply the last undone state snapshot.
   *
   * Pushes the current state onto the undo stack, pops the most recent
   * snapshot from the redo stack, and restores it via `api.setState()`.
   * No-op if nothing to redo or if the middleware is not attached.
   */
  redo(): void;

  /**
   * Clear all undo and redo history.
   *
   * Resets both stacks to empty and updates the reactive signals.
   */
  clear(): void;

  /**
   * Reactive signal indicating whether undo is available.
   *
   * Integrates with `computed()`, `effect()`, and framework adapters.
   */
  readonly canUndo: ReadonlySignal<boolean>;

  /**
   * Reactive signal indicating whether redo is available.
   *
   * Integrates with `computed()`, `effect()`, and framework adapters.
   */
  readonly canRedo: ReadonlySignal<boolean>;
};
