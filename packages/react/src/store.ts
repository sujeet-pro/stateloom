import { useCallback, useRef, useSyncExternalStore } from 'react';
import type { StoreApi } from '@stateloom/store';

/** Cached selector result for memoization. */
type SelectorCache<State, Selection> = {
  readonly state: State;
  readonly selection: Selection;
};

/**
 * Subscribe to a store's full state in a React component.
 *
 * @typeParam State - The store state type.
 * @param store - The store to subscribe to.
 * @returns The current store state.
 *
 * @example
 * ```tsx
 * import { createStore } from '@stateloom/store';
 * import { useStore } from '@stateloom/react/store';
 *
 * const store = createStore((set) => ({
 *   count: 0,
 *   increment: () => set((s) => ({ count: s.count + 1 })),
 * }));
 *
 * function Counter() {
 *   const { count, increment } = useStore(store);
 *   return <button onClick={increment}>{count}</button>;
 * }
 * ```
 */
export function useStore<State extends Record<string, unknown>>(store: StoreApi<State>): State;

/**
 * Subscribe to a derived slice of store state with optional custom equality.
 *
 * The selector extracts a value from the store state. The component only
 * re-renders when the selected value changes (per the equality function,
 * which defaults to `Object.is`).
 *
 * @typeParam State - The store state type.
 * @typeParam Selection - The type returned by the selector.
 * @param store - The store to subscribe to.
 * @param selector - A function that extracts a value from the state.
 * @param equalityFn - Custom equality check for the selected value. Defaults to `Object.is`.
 * @returns The selected value.
 *
 * @example Selector
 * ```tsx
 * const count = useStore(store, (s) => s.count);
 * ```
 *
 * @example Custom equality (shallow compare)
 * ```tsx
 * import { shallow } from '@stateloom/core';
 *
 * const { name, age } = useStore(
 *   store,
 *   (s) => ({ name: s.name, age: s.age }),
 *   shallow,
 * );
 * ```
 */
export function useStore<State extends Record<string, unknown>, Selection>(
  store: StoreApi<State>,
  selector: (state: State) => Selection,
  equalityFn?: (a: Selection, b: Selection) => boolean,
): Selection;

export function useStore<State extends Record<string, unknown>, Selection = State>(
  store: StoreApi<State>,
  selector?: (state: State) => Selection,
  equalityFn?: (a: Selection, b: Selection) => boolean,
): Selection {
  const selectorRef = useRef(selector);
  const equalityFnRef = useRef(equalityFn);
  const cacheRef = useRef<SelectorCache<State, Selection> | undefined>(undefined);

  selectorRef.current = selector;
  equalityFnRef.current = equalityFn;

  const getSnapshot = useCallback((): Selection => {
    const state = store.getState();
    const sel = selectorRef.current;

    if (!sel) {
      // SAFETY: When no selector is provided, Selection defaults to State
      // (from the overload signature). The double assertion bridges State → Selection.
      return state as unknown as Selection;
    }

    const cache = cacheRef.current;

    // Fast path: same state reference → same selection
    if (cache && Object.is(state, cache.state)) {
      return cache.selection;
    }

    const nextSelection = sel(state);

    // If equal to cached selection (per equalityFn), keep the cached reference
    if (cache) {
      const eq = equalityFnRef.current ?? Object.is;
      if (eq(cache.selection, nextSelection)) {
        cacheRef.current = { state, selection: cache.selection };
        return cache.selection;
      }
    }

    cacheRef.current = { state, selection: nextSelection };
    return nextSelection;
  }, [store]);

  const subscribe = useCallback(
    (onStoreChange: () => void) => store.subscribe(onStoreChange),
    [store],
  );

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
