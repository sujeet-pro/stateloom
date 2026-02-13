import type { Subscribable } from '@stateloom/core';

/**
 * Function to update store state with a partial value or updater function.
 *
 * When called with a partial object, the new state is created by shallow-merging
 * the partial into the current state (`Object.assign({}, current, partial)`).
 * When called with a function, the function receives the current state and must
 * return a partial object to merge.
 *
 * @typeParam T - The store state type.
 *
 * @example
 * ```typescript
 * // Partial object
 * set({ count: 1 });
 *
 * // Updater function
 * set((state) => ({ count: state.count + 1 }));
 * ```
 */
export type SetStateFn<T> = (partial: Partial<T> | ((state: T) => Partial<T>)) => void;

/**
 * Function to read the current store state.
 *
 * @typeParam T - The store state type.
 */
export type GetStateFn<T> = () => T;

/**
 * Creator function passed to `createStore`.
 *
 * Receives `set` and `get` functions and must return the initial state object,
 * which typically includes both data properties and action methods.
 *
 * @typeParam T - The store state type.
 *
 * @example
 * ```typescript
 * const creator: StateCreator<{ count: number; increment: () => void }> =
 *   (set, get) => ({
 *     count: 0,
 *     increment: () => set((s) => ({ count: s.count + 1 })),
 *   });
 * ```
 */
export type StateCreator<T> = (set: SetStateFn<T>, get: GetStateFn<T>) => T;

/**
 * Listener callback for store state changes.
 *
 * @typeParam T - The store state type.
 */
export type Listener<T> = (state: T, prevState: T) => void;

/**
 * Internal set function used within the middleware chain.
 *
 * Unlike `SetStateFn`, this always receives a resolved `Partial<T>` —
 * updater functions are resolved before entering the middleware chain.
 *
 * @typeParam T - The store state type.
 */
export type SetFn<T> = (partial: Partial<T>) => void;

/**
 * API surface exposed to middleware hooks.
 *
 * Provides read and write access to the store, plus subscription capability.
 * The `setState` method goes through the full middleware chain, allowing
 * middleware to trigger state updates during initialization or lifecycle hooks.
 *
 * @typeParam T - The store state type.
 *
 * @see {@link Middleware} for the middleware interface that receives this API
 */
export type MiddlewareAPI<T> = {
  /**
   * Read the current store state.
   *
   * @returns The current state object.
   */
  getState(): T;

  /**
   * Update the store state via the full middleware chain.
   *
   * @param partial - A partial state object or updater function.
   */
  setState: SetStateFn<T>;

  /**
   * Read the original state returned by the creator function.
   *
   * @returns The initial state snapshot (never changes).
   */
  getInitialState(): T;

  /**
   * Subscribe to state changes.
   *
   * @param listener - Callback invoked with `(newState, prevState)` on each change.
   * @returns An unsubscribe function.
   */
  subscribe(listener: Listener<T>): () => void;
};

/**
 * Middleware interface for cross-cutting store concerns.
 *
 * Middleware hooks intercept store lifecycle events: state writes,
 * subscriptions, initialization, and destruction. They form a pipeline —
 * each `onSet` handler receives a `next` function to pass control to
 * the next middleware (or the raw state update).
 *
 * @typeParam T - The store state type.
 *
 * @example
 * ```typescript
 * import type { Middleware } from '@stateloom/store';
 *
 * const logger: Middleware<{ count: number }> = {
 *   name: 'logger',
 *   onSet: (api, next, partial) => {
 *     console.log('prev:', api.getState());
 *     next(partial);
 *     console.log('next:', api.getState());
 *   },
 * };
 * ```
 *
 * @remarks
 * - Middleware `onSet` hooks **must** call `next(partial)` to pass the update
 *   through the chain. Omitting the call blocks the state update entirely.
 * - Middleware is applied in the order provided in `StoreOptions.middleware`.
 *   The first middleware in the array is the outermost wrapper.
 * - The `onGet` hook is reserved for future use with proxy-based tracking
 *   and is not triggered by the store paradigm.
 *
 * @see {@link MiddlewareAPI} for the API surface available to middleware
 * @see {@link createStore} to apply middleware to a store
 */
export type Middleware<T> = {
  /** Unique name identifying this middleware (used for debugging). */
  readonly name: string;

  /**
   * Called once after the store is fully initialized.
   *
   * @param api - The store API for reading/writing state.
   */
  readonly init?: (api: MiddlewareAPI<T>) => void;

  /**
   * Intercept a state update. Call `next(partial)` to continue the chain.
   *
   * @param api - The store API for reading state.
   * @param next - Pass control to the next middleware or the raw set.
   * @param partial - The resolved partial state being applied.
   */
  readonly onSet?: (api: MiddlewareAPI<T>, next: SetFn<T>, partial: Partial<T>) => void;

  /**
   * Intercept a property read. Reserved for proxy-based paradigms.
   *
   * @param api - The store API.
   * @param key - The property key being accessed.
   */
  readonly onGet?: (api: MiddlewareAPI<T>, key: keyof T) => void;

  /**
   * Wrap a subscriber listener before it is registered.
   *
   * Return a new listener to transform, filter, or decorate notifications.
   *
   * @param api - The store API.
   * @param listener - The original listener to wrap.
   * @returns The (possibly wrapped) listener.
   */
  readonly onSubscribe?: (api: MiddlewareAPI<T>, listener: Listener<T>) => Listener<T>;

  /**
   * Called when the store is destroyed. Use for cleanup.
   *
   * @param api - The store API.
   */
  readonly onDestroy?: (api: MiddlewareAPI<T>) => void;
};

/**
 * Options for `createStore`.
 *
 * @typeParam T - The store state type.
 *
 * @example
 * ```typescript
 * const store = createStore(creator, {
 *   middleware: [logger(), devtools({ name: 'MyStore' })],
 * });
 * ```
 */
export type StoreOptions<T> = {
  /**
   * Middleware pipeline applied to the store.
   *
   * Middleware is executed in array order: the first middleware is the
   * outermost wrapper around `setState`.
   */
  readonly middleware?: readonly Middleware<T>[];
};

/**
 * Public API of a store created by `createStore`.
 *
 * Extends `Subscribable<T>` so that framework adapters can consume stores
 * through the universal reactive contract. The `get()` method integrates
 * with the reactive dependency graph — reads inside `computed()` or
 * `effect()` are automatically tracked.
 *
 * @typeParam T - The store state type.
 *
 * @example
 * ```typescript
 * import { createStore } from '@stateloom/store';
 *
 * const store = createStore((set) => ({
 *   count: 0,
 *   increment: () => set((s) => ({ count: s.count + 1 })),
 * }));
 *
 * store.getState().count;      // 0
 * store.getState().increment();
 * store.getState().count;      // 1
 * ```
 *
 * @see {@link createStore} to create a store
 * @see {@link Subscribable} from `@stateloom/core` for the universal contract
 */
export type StoreApi<T> = {
  /**
   * Read the current state. Alias for `get()`.
   *
   * @returns The current state object.
   */
  getState(): T;

  /**
   * Update the state by shallow-merging a partial object.
   *
   * Accepts either a partial state object or an updater function
   * that receives the current state and returns a partial.
   *
   * @param partial - Partial state or updater function.
   */
  setState(partial: Partial<T> | ((state: T) => Partial<T>)): void;

  /**
   * Subscribe to state changes. The listener receives both the new
   * state and the previous state.
   *
   * @param listener - Callback invoked as `(state, prevState)` on each change.
   * @returns An unsubscribe function.
   */
  subscribe(listener: Listener<T>): () => void;

  /**
   * Read the initial state returned by the creator function.
   *
   * This value never changes — useful for reset functionality.
   *
   * @returns The initial state snapshot.
   */
  getInitialState(): T;

  /**
   * Destroy the store and release all resources.
   *
   * Clears all listeners, invokes middleware `onDestroy` hooks,
   * and disconnects from the reactive graph. Subsequent calls to
   * `setState` become no-ops.
   */
  destroy(): void;
} & Subscribable<T>;
