import { describe, it, expectTypeOf } from 'vitest';
import type { Subscribable } from '@stateloom/core';
import {
  createStore,
  type StateCreator,
  type Middleware,
  type Listener,
  type SetStateFn,
} from '../src/index.js';

describe('type inference', () => {
  it('infers state type from creator return value', () => {
    const store = createStore(() => ({ count: 0, name: 'test' }));
    expectTypeOf(store.getState()).toEqualTypeOf<{ count: number; name: string }>();
  });

  it('infers state type with action functions', () => {
    type ExpectedState = { count: number; increment: () => void };
    const store = createStore<ExpectedState>((set) => ({
      count: 0,
      increment: () => {
        set((s) => ({ count: s.count + 1 }));
      },
    }));

    expectTypeOf(store.getState()).toEqualTypeOf<ExpectedState>();
  });

  it('get() and getState() return the same type', () => {
    const store = createStore(() => ({ value: 42 }));
    expectTypeOf(store.get()).toEqualTypeOf(store.getState());
  });

  it('getInitialState() returns the same type as getState()', () => {
    const store = createStore(() => ({ value: 42 }));
    expectTypeOf(store.getInitialState()).toEqualTypeOf(store.getState());
  });

  it('StoreApi extends Subscribable', () => {
    const store = createStore(() => ({ count: 0 }));
    expectTypeOf(store).toExtend<Subscribable<{ count: number }>>();
  });

  it('subscribe listener receives state and prevState', () => {
    const _store = createStore(() => ({ count: 0 }));
    type ExpectedListener = (state: { count: number }, prevState: { count: number }) => void;
    type ActualSubscribe = typeof _store.subscribe;

    expectTypeOf<ActualSubscribe>().toBeCallableWith(((state, prevState) => {
      expectTypeOf(state).toEqualTypeOf<{ count: number }>();
      expectTypeOf(prevState).toEqualTypeOf<{ count: number }>();
    }) satisfies ExpectedListener);
  });

  it('setState accepts Partial<T>', () => {
    const store = createStore(() => ({ a: 1, b: 'x', c: true }));

    // Should accept partial objects
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expectTypeOf(store.setState).toBeCallableWith({ a: 2 });
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expectTypeOf(store.setState).toBeCallableWith({ b: 'y' });
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expectTypeOf(store.setState).toBeCallableWith({});
  });

  it('setState accepts updater function', () => {
    const store = createStore(() => ({ count: 0 }));
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expectTypeOf(store.setState).toBeCallableWith((s: { count: number }) => ({
      count: s.count + 1,
    }));
  });

  it('Middleware type is generic over state', () => {
    type MyState = { count: number; name: string };
    const mw: Middleware<MyState> = {
      name: 'test',
      onSet: (api, next, partial) => {
        expectTypeOf(api.getState()).toEqualTypeOf<MyState>();
        expectTypeOf(partial).toEqualTypeOf<Partial<MyState>>();
        next(partial);
      },
    };
    expectTypeOf(mw.name).toBeString();
  });

  it('StateCreator type matches creator function signature', () => {
    type MyState = { count: number; inc: () => void };
    const creator: StateCreator<MyState> = (set, get) => {
      expectTypeOf(set).toEqualTypeOf<SetStateFn<MyState>>();
      expectTypeOf(get).toEqualTypeOf<() => MyState>();
      return {
        count: 0,
        inc: () => {
          set((s) => ({ count: s.count + 1 }));
        },
      };
    };
    expectTypeOf(creator).toBeFunction();
  });

  it('Listener type matches (state, prevState) => void', () => {
    type MyState = { value: string };
    const listener: Listener<MyState> = (state, prevState) => {
      expectTypeOf(state).toEqualTypeOf<MyState>();
      expectTypeOf(prevState).toEqualTypeOf<MyState>();
    };
    expectTypeOf(listener).toBeFunction();
  });

  it('destroy returns void', () => {
    const store = createStore(() => ({ v: 0 }));
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expectTypeOf(store.destroy).toEqualTypeOf<() => void>();
  });

  it('supports explicit generic parameter', () => {
    type AppState = {
      count: number;
      user: string | null;
      increment: () => void;
    };

    const store = createStore<AppState>((set) => ({
      count: 0,
      user: null,
      increment: () => {
        set((s) => ({ count: s.count + 1 }));
      },
    }));

    expectTypeOf(store.getState()).toEqualTypeOf<AppState>();
  });
});
