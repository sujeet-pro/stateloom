import { describe, it, expect, vi } from 'vitest';
import { createStore, type Middleware, type MiddlewareAPI, type SetFn } from '../src/index.js';

type CountState = {
  count: number;
  increment: () => void;
};

function createCountStore(middleware?: Middleware<CountState>[]) {
  return createStore<CountState>(
    (set) => ({
      count: 0,
      increment: () => {
        set((s) => ({ count: s.count + 1 }));
      },
    }),
    middleware ? { middleware } : undefined,
  );
}

describe('middleware', () => {
  // --- onSet ---

  it('intercepts setState via onSet', () => {
    const onSet = vi.fn(
      (_api: MiddlewareAPI<CountState>, next: SetFn<CountState>, partial: Partial<CountState>) => {
        next(partial);
      },
    );

    const mw: Middleware<CountState> = { name: 'test', onSet };
    const store = createCountStore([mw]);

    store.setState({ count: 5 });
    expect(onSet).toHaveBeenCalledOnce();
    expect(store.getState().count).toBe(5);
  });

  it('receives resolved partial (not updater function) in onSet', () => {
    const onSet = vi.fn(
      (_api: MiddlewareAPI<CountState>, next: SetFn<CountState>, partial: Partial<CountState>) => {
        next(partial);
      },
    );

    const mw: Middleware<CountState> = { name: 'test', onSet };
    const store = createCountStore([mw]);

    store.setState((s) => ({ count: s.count + 10 }));

    expect(onSet).toHaveBeenCalledWith(expect.anything(), expect.any(Function), { count: 10 });
  });

  it('blocks state update when onSet does not call next', () => {
    const mw: Middleware<CountState> = {
      name: 'blocker',
      onSet: () => {
        // intentionally not calling next
      },
    };

    const store = createCountStore([mw]);
    store.setState({ count: 99 });
    expect(store.getState().count).toBe(0);
  });

  it('can modify partial before passing to next', () => {
    const mw: Middleware<CountState> = {
      name: 'doubler',
      onSet: (_api, next, partial) => {
        const doubled = { ...partial };
        if ('count' in doubled && typeof doubled.count === 'number') {
          doubled.count = doubled.count * 2;
        }
        next(doubled);
      },
    };

    const store = createCountStore([mw]);
    store.setState({ count: 5 });
    expect(store.getState().count).toBe(10);
  });

  it('chains multiple middleware in order (first = outermost)', () => {
    const order: string[] = [];

    const mw1: Middleware<CountState> = {
      name: 'first',
      onSet: (_api, next, partial) => {
        order.push('first-before');
        next(partial);
        order.push('first-after');
      },
    };

    const mw2: Middleware<CountState> = {
      name: 'second',
      onSet: (_api, next, partial) => {
        order.push('second-before');
        next(partial);
        order.push('second-after');
      },
    };

    const store = createStore<CountState>(
      (set) => ({
        count: 0,
        increment: () => {
          set((s) => ({ count: s.count + 1 }));
        },
      }),
      { middleware: [mw1, mw2] },
    );

    store.setState({ count: 1 });

    expect(order).toEqual(['first-before', 'second-before', 'second-after', 'first-after']);
  });

  it('provides api.getState() with current state inside onSet', () => {
    const mw: Middleware<CountState> = {
      name: 'state-reader',
      onSet: (api, next, partial) => {
        expect(api.getState().count).toBe(0);
        next(partial);
        expect(api.getState().count).toBe(5);
      },
    };

    const store = createCountStore([mw]);
    store.setState({ count: 5 });
  });

  it('applies onSet to actions via the creator set function', () => {
    const onSet = vi.fn(
      (_api: MiddlewareAPI<CountState>, next: SetFn<CountState>, partial: Partial<CountState>) => {
        next(partial);
      },
    );

    const mw: Middleware<CountState> = { name: 'test', onSet };
    const store = createCountStore([mw]);

    store.getState().increment();
    expect(onSet).toHaveBeenCalledOnce();
    expect(store.getState().count).toBe(1);
  });

  // --- init ---

  it('calls init after store is fully initialized', () => {
    const init = vi.fn((api: MiddlewareAPI<CountState>) => {
      expect(api.getState().count).toBe(0);
      expect(api.getInitialState().count).toBe(0);
    });

    const mw: Middleware<CountState> = { name: 'test', init };
    createCountStore([mw]);

    expect(init).toHaveBeenCalledOnce();
  });

  it('can call setState during init (goes through middleware chain)', () => {
    const onSet = vi.fn(
      (_api: MiddlewareAPI<CountState>, next: SetFn<CountState>, partial: Partial<CountState>) => {
        next(partial);
      },
    );

    const mw: Middleware<CountState> = {
      name: 'hydrator',
      init: (api) => {
        api.setState({ count: 42 });
      },
      onSet,
    };

    const store = createCountStore([mw]);
    expect(store.getState().count).toBe(42);
    expect(onSet).toHaveBeenCalledOnce();
  });

  // --- onSubscribe ---

  it('wraps listener via onSubscribe', () => {
    const mw: Middleware<CountState> = {
      name: 'subscribe-wrapper',
      onSubscribe: (_api, listener) => {
        return (state, prevState) => {
          listener({ ...state, count: state.count * 10 }, prevState);
        };
      },
    };

    const store = createCountStore([mw]);
    const listener = vi.fn();
    store.subscribe(listener);

    store.setState({ count: 3 });

    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({ count: 30 }),
      expect.anything(),
    );
  });

  it('chains onSubscribe across multiple middleware', () => {
    const mw1: Middleware<CountState> = {
      name: 'mw1',
      onSubscribe: (_api, listener) => {
        return (state, prevState) => {
          listener({ ...state, count: state.count + 1 }, prevState);
        };
      },
    };

    const mw2: Middleware<CountState> = {
      name: 'mw2',
      onSubscribe: (_api, listener) => {
        return (state, prevState) => {
          listener({ ...state, count: state.count * 2 }, prevState);
        };
      },
    };

    const store = createStore<CountState>(
      (set) => ({
        count: 0,
        increment: () => {
          set((s) => ({ count: s.count + 1 }));
        },
      }),
      { middleware: [mw1, mw2] },
    );

    const listener = vi.fn();
    store.subscribe(listener);
    store.setState({ count: 5 });

    // mw1 wraps first: +1 → mw2 wraps second: *2
    // Result: (5 + 1) * 2 = 12
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({ count: 12 }),
      expect.anything(),
    );
  });

  // --- onDestroy ---

  it('calls onDestroy when store is destroyed', () => {
    const onDestroy = vi.fn();
    const mw: Middleware<CountState> = { name: 'test', onDestroy };
    const store = createCountStore([mw]);

    store.destroy();
    expect(onDestroy).toHaveBeenCalledOnce();
  });

  it('calls onDestroy only once (idempotent destroy)', () => {
    const onDestroy = vi.fn();
    const mw: Middleware<CountState> = { name: 'test', onDestroy };
    const store = createCountStore([mw]);

    store.destroy();
    store.destroy();
    expect(onDestroy).toHaveBeenCalledOnce();
  });

  it('calls onDestroy for all middleware', () => {
    const onDestroy1 = vi.fn();
    const onDestroy2 = vi.fn();

    const store = createStore<CountState>(
      (set) => ({
        count: 0,
        increment: () => {
          set((s) => ({ count: s.count + 1 }));
        },
      }),
      {
        middleware: [
          { name: 'mw1', onDestroy: onDestroy1 },
          { name: 'mw2', onDestroy: onDestroy2 },
        ],
      },
    );

    store.destroy();
    expect(onDestroy1).toHaveBeenCalledOnce();
    expect(onDestroy2).toHaveBeenCalledOnce();
  });

  // --- Middleware with no hooks ---

  it('handles middleware with only a name (no hooks)', () => {
    const mw: Middleware<CountState> = { name: 'noop' };
    const store = createCountStore([mw]);

    store.setState({ count: 1 });
    expect(store.getState().count).toBe(1);
  });

  // --- Full pipeline ---

  it('supports a full middleware lifecycle', () => {
    const log: string[] = [];

    const mw: Middleware<CountState> = {
      name: 'full',
      init: () => {
        log.push('init');
      },
      onSet: (_api, next, partial) => {
        log.push('onSet');
        next(partial);
      },
      onSubscribe: (_api, listener) => {
        log.push('onSubscribe');
        return listener;
      },
      onDestroy: () => {
        log.push('onDestroy');
      },
    };

    const store = createCountStore([mw]);
    store.subscribe(vi.fn());
    store.setState({ count: 1 });
    store.destroy();

    expect(log).toEqual(['init', 'onSubscribe', 'onSet', 'onDestroy']);
  });
});
