import type { Draft } from 'immer';

// ---------------------------------------------------------------------------
// Local structural declarations matching @stateloom/store types.
// No runtime dependency on store — these are structurally compatible.
// ---------------------------------------------------------------------------

/**
 * Function to update store state with a partial value or updater function.
 *
 * @typeParam T - The store state type.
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
 * Receives `set` and `get` and returns the initial state object.
 *
 * @typeParam T - The store state type.
 */
export type StateCreator<T> = (set: SetStateFn<T>, get: GetStateFn<T>) => T;

// ---------------------------------------------------------------------------
// Immer-specific types
// ---------------------------------------------------------------------------

/**
 * Enhanced set function that accepts Immer draft updaters.
 *
 * When called with a function, the function receives a mutable Immer `Draft<T>`
 * and can modify it in place. When called with a partial object, it passes
 * through directly with zero overhead.
 *
 * @typeParam T - The store state type.
 *
 * @example
 * ```typescript
 * // Draft updater — mutate in place
 * set((draft) => { draft.count++; });
 *
 * // Plain partial — no Immer overhead
 * set({ count: 0 });
 * ```
 */
export type ImmerSetStateFn<T> = (partial: Partial<T> | ((draft: Draft<T>) => void)) => void;

/**
 * Creator function that receives an Immer-enhanced `set` function.
 *
 * The `set` function accepts either a plain `Partial<T>` or a draft
 * updater `(draft: Draft<T>) => void`. The `get` function returns
 * the current state.
 *
 * @typeParam T - The store state type.
 *
 * @example
 * ```typescript
 * const creator: ImmerStateCreator<{ count: number }> = (set, get) => ({
 *   count: 0,
 *   increment: () => set((draft) => { draft.count++; }),
 * });
 * ```
 */
export type ImmerStateCreator<T> = (set: ImmerSetStateFn<T>, get: GetStateFn<T>) => T;

/**
 * Structural interface for any object with `getState()` and `setState()`.
 *
 * Used by `produceState` to accept stores without importing `@stateloom/store`.
 *
 * @typeParam T - The state type.
 */
export type StateLike<T> = {
  /** Read the current state. */
  getState(): T;

  /** Update the state with a partial object or updater function. */
  setState(partial: Partial<T> | ((state: T) => Partial<T>)): void;
};
