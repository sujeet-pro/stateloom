import { produce } from 'immer';
import type { Draft } from 'immer';
import type { StateLike } from './types.js';

/**
 * Apply an Immer draft mutation to a store's state from outside the creator.
 *
 * Use this when you need to update a store via `store.setState()` but want
 * Immer's mutable draft syntax instead of returning a partial object.
 *
 * @typeParam T - The store state type.
 * @param store - Any object with `getState()` and `setState()` (e.g. a `StoreApi<T>`).
 * @param recipe - A function that receives a mutable `Draft<T>` and modifies it in place.
 *
 * @example
 * ```typescript
 * import { createStore } from '@stateloom/store';
 * import { produceState } from '@stateloom/immer';
 *
 * const store = createStore((set) => ({
 *   items: [] as string[],
 *   count: 0,
 * }));
 *
 * produceState(store, (draft) => {
 *   draft.items.push('new item');
 *   draft.count++;
 * });
 * ```
 *
 * @remarks
 * - The recipe function must not return a value — it modifies the draft in place.
 * - The produced state is passed to `store.setState()` via an updater function,
 *   so it flows through the full middleware chain.
 * - `store` is typed structurally via `StateLike<T>`, so any object matching
 *   `{ getState(): T; setState(...): void }` works — no `@stateloom/store` import required.
 */
export function produceState<T>(store: StateLike<T>, recipe: (draft: Draft<T>) => void): void {
  store.setState(
    (currentState) =>
      // SAFETY: produce() returns a full T (same shape as currentState),
      // which is assignable to Partial<T>. The store's setState updater
      // must return Partial<T>, so we widen the full T to match.
      produce(currentState, recipe) as Partial<T>,
  );
}
