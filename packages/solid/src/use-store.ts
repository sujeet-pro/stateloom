import { createSignal, onCleanup } from 'solid-js';
import type { Accessor } from 'solid-js';
import { effect } from '@stateloom/core';
import type { Subscribable } from '@stateloom/core';

/**
 * Subscribe to a store's full state in a Solid component.
 *
 * Bridges any `Subscribable<T>` to a Solid accessor. Without a selector,
 * returns the full state. The accessor updates whenever the store notifies.
 *
 * @typeParam T - The full state type of the store.
 * @param store - Any `Subscribable<T>` — typically a `StoreApi<T>` from `@stateloom/store`.
 * @returns A Solid accessor for the full state.
 *
 * @example
 * ```typescript
 * import { createStore } from '@stateloom/store';
 * import { useStore } from '@stateloom/solid';
 *
 * const store = createStore((set) => ({
 *   count: 0,
 *   increment: () => set((s) => ({ count: s.count + 1 })),
 * }));
 *
 * function Counter() {
 *   const state = useStore(store);
 *   return <button onClick={state().increment}>{state().count}</button>;
 * }
 * ```
 *
 * @see {@link useSignal} for raw signal bridging
 */
export function useStore<T>(store: Subscribable<T>): Accessor<T>;

/**
 * Subscribe to a derived slice of a store's state in a Solid component.
 *
 * The selector extracts a value from the full state. The accessor only
 * updates when the selected value changes according to the equality
 * function (`Object.is` by default), preventing unnecessary re-renders
 * when unrelated parts of the state change.
 *
 * @typeParam T - The full state type of the store.
 * @typeParam U - The derived (selected) value type.
 * @param store - Any `Subscribable<T>` — typically a `StoreApi<T>` from `@stateloom/store`.
 * @param selector - Function that extracts a derived value from the full state.
 * @param equals - Custom equality function. Defaults to `Object.is`.
 * @returns A Solid accessor for the selected value.
 *
 * @example Selecting a slice
 * ```typescript
 * import { createStore } from '@stateloom/store';
 * import { useStore } from '@stateloom/solid';
 *
 * const store = createStore((set) => ({
 *   count: 0,
 *   name: 'Alice',
 *   increment: () => set((s) => ({ count: s.count + 1 })),
 * }));
 *
 * function CountDisplay() {
 *   const count = useStore(store, (s) => s.count);
 *   return <span>{count()}</span>;
 * }
 * ```
 *
 * @example Custom equality
 * ```typescript
 * import { useStore } from '@stateloom/solid';
 *
 * const items = useStore(
 *   store,
 *   (s) => s.items,
 *   (a, b) => a.length === b.length,
 * );
 * ```
 *
 * @remarks
 * - The selector should be a pure function — no side effects.
 * - Without a selector, behaves identically to `useSignal(store)`.
 * - Uses StateLoom `effect()` internally for full reactive graph integration.
 * - Also subscribes via `subscribe()` so raw `Subscribable` objects that
 *   don't participate in the reactive graph still trigger updates.
 * - Uses `setValue(() => next)` to safely handle function-typed values.
 * - Cleanup is automatic via `onCleanup`.
 *
 * @see {@link useSignal} for raw signal bridging
 */
export function useStore<T, U>(
  store: Subscribable<T>,
  selector: (state: T) => U,
  equals?: (a: U, b: U) => boolean,
): Accessor<U>;

export function useStore<T, U = T>(
  store: Subscribable<T>,
  selector?: (state: T) => U,
  equals: (a: U, b: U) => boolean = Object.is,
): Accessor<U> {
  // SAFETY: When no selector is provided, T and U are the same type (U defaults to T).
  // The double assertion is required because TypeScript cannot narrow the default generic.
  const select = selector ?? ((state: T) => state as unknown as U);
  let currentValue = select(store.get());
  const [value, setValue] = createSignal<U>(currentValue, { equals: false });

  const update = (state: T) => {
    const nextValue = select(state);
    if (!equals(currentValue, nextValue)) {
      currentValue = nextValue;
      setValue(() => nextValue);
    }
  };

  // Use core effect() for graph-integrated subscribables (signals, computed, stores).
  const dispose = effect(() => {
    update(store.get());
    return undefined;
  });

  // Also subscribe for non-graph subscribables (plain Subscribable objects).
  const unsubscribe = store.subscribe((next) => {
    update(next);
  });

  onCleanup(() => {
    dispose();
    unsubscribe();
  });

  return value;
}
