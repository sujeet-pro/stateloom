import type { MockStoreApi, MockStoreListener } from './types.js';

/**
 * Create a mock store structurally compatible with `StoreApi<T>`.
 *
 * The returned object declares `get()`, `getState()`, `setState()`,
 * `subscribe()`, `getInitialState()`, and `destroy()` — the same
 * surface as `StoreApi<T>` from `@stateloom/store`. Structural typing
 * makes it assignable at call sites without importing the store package.
 *
 * Additional test helpers `getStateHistory()` and `reset()` make it
 * easy to assert state transitions and clean up between tests.
 *
 * @typeParam T - The store state type (must be an object).
 * @param initialState - The initial state object.
 * @returns A mock store with test helper methods.
 *
 * @example
 * ```typescript
 * import { mockStore } from '@stateloom/testing';
 *
 * const store = mockStore({ count: 0, name: 'test' });
 *
 * store.setState({ count: 1 });
 * store.getState(); // { count: 1, name: 'test' }
 *
 * store.setState((s) => ({ count: s.count + 1 }));
 * store.getState(); // { count: 2, name: 'test' }
 * ```
 *
 * @example State history for assertions
 * ```typescript
 * const store = mockStore({ value: 'a' });
 * store.setState({ value: 'b' });
 * store.setState({ value: 'c' });
 *
 * store.getStateHistory();
 * // [{ value: 'a' }, { value: 'b' }, { value: 'c' }]
 * ```
 *
 * @remarks
 * - `setState` performs a shallow merge: `Object.assign({}, current, partial)`.
 * - After `destroy()`, `setState` becomes a no-op.
 * - `reset()` restores initial state, clears subscribers/history, and un-destroys.
 * - `getInitialState()` returns a frozen copy of the initial state.
 *
 * @see {@link MockStoreApi} for the full interface
 */
export function mockStore<T extends Record<string, unknown>>(initialState: T): MockStoreApi<T> {
  const frozenInitial = Object.freeze({ ...initialState });
  let state: T = { ...initialState };
  let destroyed = false;
  const listeners = new Set<MockStoreListener<T>>();
  const history: T[] = [{ ...initialState }];

  return {
    get(): T {
      return state;
    },

    getState(): T {
      return state;
    },

    setState(partial: Partial<T> | ((s: T) => Partial<T>)): void {
      if (destroyed) return;

      const prevState = state;
      const resolved = typeof partial === 'function' ? partial(state) : partial;
      state = Object.assign({}, state, resolved);
      history.push({ ...state });

      for (const listener of listeners) {
        listener(state, prevState);
      }
    },

    subscribe(listener: MockStoreListener<T>): () => void {
      listeners.add(listener);
      let active = true;
      return () => {
        if (active) {
          active = false;
          listeners.delete(listener);
        }
      };
    },

    getInitialState(): T {
      return frozenInitial;
    },

    destroy(): void {
      destroyed = true;
    },

    getStateHistory(): readonly T[] {
      return history;
    },

    reset(): void {
      state = { ...initialState };
      destroyed = false;
      listeners.clear();
      history.length = 0;
      history.push({ ...initialState });
    },
  };
}
