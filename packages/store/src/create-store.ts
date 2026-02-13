import { signal, type Signal } from '@stateloom/core';
import type { StoreApi, StateCreator, StoreOptions, Middleware, Listener, SetFn } from './types.js';

/** No-op unsubscribe for destroyed stores. */
function noop(): void {
  /* intentionally empty */
}

/** Build the middleware onSet chain, bottom-up so the first middleware is outermost. */
function buildSetChain<T>(
  rawSet: SetFn<T>,
  middlewares: readonly Middleware<T>[],
  api: StoreApi<T>,
): SetFn<T> {
  let chain: SetFn<T> = rawSet;

  for (let i = middlewares.length - 1; i >= 0; i--) {
    const mw = middlewares[i];
    if (mw?.onSet !== undefined) {
      const nextSet = chain;
      const onSet = mw.onSet;
      chain = (partial) => {
        onSet(api, nextSet, partial);
      };
    }
  }

  return chain;
}

/**
 * Create a store with co-located state and actions.
 *
 * A store wraps a core `signal` internally — all reactive guarantees
 * (glitch-free updates, batching, scoping) carry over automatically.
 * The creator function receives `set` and `get` and returns an object
 * containing both state data and action methods.
 *
 * @param creator - Factory that receives `(set, get)` and returns the initial state.
 * @param options - Optional configuration including middleware.
 * @returns A `StoreApi<T>` for reading, writing, and subscribing to state.
 *
 * @example Basic counter store
 * ```typescript
 * import { createStore } from '@stateloom/store';
 *
 * const counter = createStore((set, get) => ({
 *   count: 0,
 *   increment: () => set((s) => ({ count: s.count + 1 })),
 *   decrement: () => set((s) => ({ count: s.count - 1 })),
 *   reset: () => set({ count: 0 }),
 * }));
 *
 * counter.getState().count;        // 0
 * counter.getState().increment();
 * counter.getState().count;        // 1
 * ```
 *
 * @example With middleware
 * ```typescript
 * import { createStore } from '@stateloom/store';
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
 *
 * const store = createStore(
 *   (set) => ({ count: 0, inc: () => set((s) => ({ count: s.count + 1 })) }),
 *   { middleware: [logger] },
 * );
 * ```
 *
 * @remarks
 * - `setState` shallow-merges via `Object.assign({}, currentState, partial)`.
 *   A new object reference is always created, so `subscribe` fires on every call.
 * - The `get()` method integrates with the reactive graph — reads inside
 *   `computed()` or `effect()` are automatically tracked as dependencies.
 * - Middleware `onSet` hooks form a chain. Each must call `next(partial)` to
 *   pass the update through. Omitting the call blocks the update.
 * - Calling `setState` on a destroyed store is a no-op.
 * - `setState` during the creator function bypasses middleware and operates
 *   directly on the state (the middleware chain is not yet built).
 *
 * @see {@link StoreApi} for the returned store interface
 * @see {@link Middleware} for the middleware hook interface
 */
export function createStore<T extends Record<string, unknown>>(
  creator: StateCreator<T>,
  options?: StoreOptions<T>,
): StoreApi<T> {
  // --- Mutable state closed over by all methods ---
  let state: T;
  let isDestroyed = false;

  // Assigned twice: init as undefined, then set to signal after bootstrap.
  let signalRef: Signal<T> | undefined = undefined;

  const listeners = new Set<Listener<T>>();
  const middlewares: readonly Middleware<T>[] = options?.middleware ?? [];

  // --- State access ---

  /** Read current state. Triggers reactive tracking once signal exists. */
  const getState = (): T => {
    if (signalRef !== undefined) return signalRef.get();
    return state;
  };

  // --- setState pipeline ---

  /**
   * The active set function. Starts as the pre-signal raw set (used
   * during creator execution) and is replaced with the middleware chain
   * after bootstrap. Assigned twice, so `let` is correct.
   */
  let setFn: SetFn<T> = (partial) => {
    // SAFETY: Object.assign({}, state, partial) produces a T because `state` is T
    // and `partial` is Partial<T> — the result has all keys of T with correct types.
    state = Object.assign({}, state, partial) as T;
  };

  /**
   * Public setState — resolves updater functions then routes through
   * the active setFn (pre-signal rawSet during bootstrap, middleware
   * chain after).
   */
  const setState = (partial: Partial<T> | ((s: T) => Partial<T>)): void => {
    if (isDestroyed) return;
    const resolved = typeof partial === 'function' ? partial(state) : partial;
    setFn(resolved);
  };

  // --- Subscribe ---

  /** Subscribe to state changes with (state, prevState) tracking. */
  const subscribe = (listener: Listener<T>): (() => void) => {
    if (isDestroyed) return noop;

    // Wrap in reverse so the first middleware is the outermost wrapper
    // (its onSubscribe is invoked first when a notification fires).
    let wrappedListener = listener;
    for (let i = middlewares.length - 1; i >= 0; i--) {
      const mw = middlewares[i];
      if (mw?.onSubscribe !== undefined) {
        wrappedListener = mw.onSubscribe(api, wrappedListener);
      }
    }

    listeners.add(wrappedListener);
    return () => {
      listeners.delete(wrappedListener);
    };
  };

  // --- Destroy ---

  /** Destroy the store and release all resources. */
  const destroy = (): void => {
    if (isDestroyed) return;
    isDestroyed = true;

    for (const mw of middlewares) {
      mw.onDestroy?.(api);
    }

    listeners.clear();
    signalUnsub();
  };

  // ================================================================
  // Bootstrap sequence
  // ================================================================

  // 1. Run creator to produce initial state.
  //    setState calls during creation use the pre-signal setFn.
  state = creator(setState, getState);
  const initialState = state;

  // 2. Create API object. Methods are closures over mutable state above.
  const api: StoreApi<T> = {
    get: getState,
    getState,
    setState,
    subscribe,
    getInitialState: () => initialState,
    destroy,
  };

  // 3. Create reactive signal backing the store.
  const stateSignal = signal(state);
  signalRef = stateSignal;

  // 4. Create post-signal rawSet that also pushes to the signal.
  const rawSet: SetFn<T> = (partial) => {
    // SAFETY: Object.assign({}, state, partial) produces a T because `state` is T
    // and `partial` is Partial<T> — the result has all keys of T with correct types.
    state = Object.assign({}, state, partial) as T;
    stateSignal.set(state);
  };

  // 5. Build middleware onSet chain and switch the active set function.
  setFn = buildSetChain(rawSet, middlewares, api);

  // 6. Forward signal notifications to store listeners with prevState tracking.
  let prevState = state;
  const signalUnsub = stateSignal.subscribe((newState) => {
    if (isDestroyed) return;
    const prev = prevState;
    prevState = newState;
    for (const listener of listeners) {
      listener(newState, prev);
    }
  });

  // 7. Initialize middleware (store is fully operational).
  for (const mw of middlewares) {
    mw.init?.(api);
  }

  return api;
}
