import { produce } from 'immer';
import type { Draft } from 'immer';
import type { StateCreator, SetStateFn, GetStateFn, ImmerStateCreator } from './types.js';

/**
 * Wrap a state creator to enable Immer's mutable draft syntax in `set()` calls.
 *
 * The returned creator is a standard `StateCreator<T>` that can be passed
 * directly to `createStore`. Inside the creator, the `set` function accepts
 * either a plain `Partial<T>` (passed through with zero overhead) or a
 * draft updater `(draft: Draft<T>) => void` (routed through Immer's `produce`).
 *
 * @typeParam T - The store state type (must extend `Record<string, unknown>`).
 * @param creator - A creator function that receives the Immer-enhanced `set` and standard `get`.
 * @returns A standard `StateCreator<T>` compatible with `createStore`.
 *
 * @example Basic usage
 * ```typescript
 * import { createStore } from '@stateloom/store';
 * import { immer } from '@stateloom/immer';
 *
 * const store = createStore(
 *   immer((set, get) => ({
 *     count: 0,
 *     increment: () => set((draft) => { draft.count++; }),
 *     reset: () => set({ count: 0 }),
 *   }))
 * );
 * ```
 *
 * @example Nested mutations
 * ```typescript
 * const store = createStore(
 *   immer((set) => ({
 *     todos: [] as Array<{ text: string; done: boolean }>,
 *     addTodo: (text: string) =>
 *       set((draft) => { draft.todos.push({ text, done: false }); }),
 *     toggleTodo: (index: number) =>
 *       set((draft) => { draft.todos[index].done = !draft.todos[index].done; }),
 *   }))
 * );
 * ```
 *
 * @remarks
 * - Function updaters are detected via `typeof partial === 'function'` and
 *   routed through `produce(currentState, recipe)`. The result is passed
 *   to the store's real `set` as a full state object via an updater that
 *   returns the produced state as `Partial<T>`.
 * - Plain `Partial<T>` objects bypass Immer entirely — no `produce` overhead.
 * - Immer's `produce` returns a frozen object, but the store's internal
 *   `Object.assign({}, state, partial)` creates a fresh unfrozen copy,
 *   so downstream code is unaffected.
 * - The `get()` function is passed through unchanged, returning the
 *   current (non-draft) state.
 */
export function immer<T extends Record<string, unknown>>(
  creator: ImmerStateCreator<T>,
): StateCreator<T> {
  return (set: SetStateFn<T>, get: GetStateFn<T>): T => {
    const immerSet = (partial: Partial<T> | ((draft: Draft<T>) => void)): void => {
      if (typeof partial === 'function') {
        const recipe = partial;
        // SAFETY: produce() returns a full T (same shape as currentState),
        // which is assignable to Partial<T>. The store's setState accepts
        // Partial<T> | ((state: T) => Partial<T>), so we widen to match.
        set((currentState) => produce(currentState, recipe) as Partial<T>);
      } else {
        set(partial);
      }
    };

    return creator(immerSet, get);
  };
}
