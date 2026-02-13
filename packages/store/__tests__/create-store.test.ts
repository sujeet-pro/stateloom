import { describe, it, expect, vi } from 'vitest';
import { computed, effect, batch } from '@stateloom/core';
import { createStore } from '../src/index.js';

describe('createStore', () => {
  // --- Basic creation ---

  it('creates a store with initial state from creator', () => {
    const store = createStore(() => ({ count: 0, name: 'test' }));
    expect(store.getState()).toEqual({ count: 0, name: 'test' });
  });

  it('returns the same state from get() and getState()', () => {
    const store = createStore(() => ({ value: 42 }));
    expect(store.get()).toBe(store.getState());
  });

  it('returns the initial state from getInitialState()', () => {
    type State = { count: number; increment: () => void };
    const store = createStore<State>((set) => ({
      count: 0,
      increment: () => {
        set((s) => ({ count: s.count + 1 }));
      },
    }));

    store.getState().increment();
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    expect(store.getInitialState()).toEqual({ count: 0, increment: expect.any(Function) });
    expect(store.getState().count).toBe(1);
  });

  it('provides set and get to the creator', () => {
    type State = { count: number; increment: () => void; getDouble: () => number };
    const store = createStore<State>((set, get) => ({
      count: 0,
      increment: () => {
        set((s) => ({ count: s.count + 1 }));
      },
      getDouble: () => get().count * 2,
    }));

    store.getState().increment();
    expect(store.getState().getDouble()).toBe(2);
  });

  // --- setState ---

  it('merges partial state with Object.assign semantics', () => {
    const store = createStore(() => ({ a: 1, b: 2, c: 3 }));

    store.setState({ a: 10 });
    expect(store.getState()).toEqual({ a: 10, b: 2, c: 3 });
  });

  it('accepts an updater function', () => {
    const store = createStore(() => ({ count: 0 }));

    store.setState((s) => ({ count: s.count + 5 }));
    expect(store.getState().count).toBe(5);
  });

  it('creates a new object reference on every setState', () => {
    const store = createStore(() => ({ count: 0 }));
    const prev = store.getState();

    store.setState({});
    expect(store.getState()).not.toBe(prev);
  });

  it('preserves action functions across setState', () => {
    type State = { count: number; increment: () => void };
    const store = createStore<State>((set) => ({
      count: 0,
      increment: () => {
        set((s) => ({ count: s.count + 1 }));
      },
    }));

    store.setState({ count: 10 });
    expect(store.getState().increment).toBeTypeOf('function');
    store.getState().increment();
    expect(store.getState().count).toBe(11);
  });

  it('handles multiple sequential setState calls', () => {
    const store = createStore(() => ({ a: 0, b: 0 }));

    store.setState({ a: 1 });
    store.setState({ b: 2 });
    expect(store.getState()).toEqual({ a: 1, b: 2 });
  });

  // --- subscribe ---

  it('notifies listeners on state change with state and prevState', () => {
    const store = createStore(() => ({ count: 0 }));
    const listener = vi.fn();

    store.subscribe(listener);
    store.setState({ count: 1 });

    expect(listener).toHaveBeenCalledOnce();
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({ count: 1 }),
      expect.objectContaining({ count: 0 }),
    );
  });

  it('supports multiple listeners', () => {
    const store = createStore(() => ({ v: 0 }));
    const listener1 = vi.fn();
    const listener2 = vi.fn();

    store.subscribe(listener1);
    store.subscribe(listener2);
    store.setState({ v: 1 });

    expect(listener1).toHaveBeenCalledOnce();
    expect(listener2).toHaveBeenCalledOnce();
  });

  it('stops notifying after unsubscribe', () => {
    const store = createStore(() => ({ v: 0 }));
    const listener = vi.fn();

    const unsub = store.subscribe(listener);
    store.setState({ v: 1 });
    expect(listener).toHaveBeenCalledOnce();

    unsub();
    store.setState({ v: 2 });
    expect(listener).toHaveBeenCalledOnce();
  });

  it('returns a no-op from subscribe on a destroyed store', () => {
    const store = createStore(() => ({ v: 0 }));
    store.destroy();

    const unsub = store.subscribe(vi.fn());
    expect(unsub).toBeTypeOf('function');
    unsub(); // should not throw
  });

  // --- destroy ---

  it('clears all listeners on destroy', () => {
    const store = createStore(() => ({ v: 0 }));
    const listener = vi.fn();
    store.subscribe(listener);

    store.destroy();
    store.setState({ v: 1 });
    expect(listener).not.toHaveBeenCalled();
  });

  it('makes setState a no-op after destroy', () => {
    const store = createStore(() => ({ count: 0 }));
    store.destroy();

    store.setState({ count: 99 });
    expect(store.getState().count).toBe(0);
  });

  it('is idempotent — calling destroy multiple times does not throw', () => {
    const store = createStore(() => ({ v: 0 }));
    store.destroy();
    expect(() => {
      store.destroy();
    }).not.toThrow();
  });

  // --- Actions ---

  it('supports sync actions via set', () => {
    type State = { items: string[]; addItem: (item: string) => void };
    const store = createStore<State>((set) => ({
      items: [] as string[],
      addItem: (item: string) => {
        set((s) => ({ items: [...s.items, item] }));
      },
    }));

    store.getState().addItem('a');
    store.getState().addItem('b');
    expect(store.getState().items).toEqual(['a', 'b']);
  });

  it('supports async actions', async () => {
    type State = { data: string | null; loading: boolean; fetchData: () => Promise<void> };
    const store = createStore<State>((set) => ({
      data: null as string | null,
      loading: false,
      fetchData: async () => {
        set({ loading: true });
        const data = await Promise.resolve('result');
        set({ data, loading: false });
      },
    }));

    await store.getState().fetchData();
    expect(store.getState().data).toBe('result');
    expect(store.getState().loading).toBe(false);
  });

  it('reads latest state via get() in actions', () => {
    type State = { count: number; incrementBy: (n: number) => void };
    const store = createStore<State>((set, get) => ({
      count: 0,
      incrementBy: (n: number) => {
        const current = get().count;
        set({ count: current + n });
      },
    }));

    store.getState().incrementBy(5);
    store.getState().incrementBy(3);
    expect(store.getState().count).toBe(8);
  });

  // --- Batch integration ---

  it('defers notifications inside batch()', () => {
    const store = createStore(() => ({ a: 0, b: 0 }));
    const listener = vi.fn();
    store.subscribe(listener);

    batch(() => {
      store.setState({ a: 1 });
      store.setState({ b: 2 });
    });

    expect(listener).toHaveBeenCalledOnce();
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({ a: 1, b: 2 }),
      expect.objectContaining({ a: 0, b: 0 }),
    );
  });

  it('returns latest state inside batch via getState()', () => {
    const store = createStore(() => ({ count: 0 }));

    batch(() => {
      store.setState({ count: 1 });
      expect(store.getState().count).toBe(1);

      store.setState({ count: 2 });
      expect(store.getState().count).toBe(2);
    });
  });

  // --- Reactive graph integration ---

  it('integrates with computed() for derived state', () => {
    const store = createStore(() => ({ count: 0 }));
    const doubled = computed(() => store.get().count * 2);

    expect(doubled.get()).toBe(0);
    store.setState({ count: 5 });
    expect(doubled.get()).toBe(10);
  });

  it('integrates with effect() for side effects', () => {
    const store = createStore(() => ({ value: 'initial' }));
    const fn = vi.fn();

    effect(() => {
      fn(store.get().value);
      return undefined;
    });

    expect(fn).toHaveBeenCalledWith('initial');

    store.setState({ value: 'updated' });
    expect(fn).toHaveBeenCalledWith('updated');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  // --- Subscribable contract ---

  it('implements Subscribable<T> — get() and subscribe()', () => {
    const store = createStore(() => ({ n: 0 }));

    // Subscribable.get()
    expect(store.get()).toEqual({ n: 0 });

    // Subscribable.subscribe() — accepts (value: T) => void
    const listener = vi.fn();
    store.subscribe(listener);
    store.setState({ n: 1 });

    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({ n: 1 }),
      expect.objectContaining({ n: 0 }),
    );
  });

  // --- Edge cases ---

  it('handles setState with empty partial', () => {
    const store = createStore(() => ({ count: 0 }));
    const listener = vi.fn();
    store.subscribe(listener);

    store.setState({});

    // Still notifies (new object reference)
    expect(listener).toHaveBeenCalledOnce();
    expect(store.getState().count).toBe(0);
  });

  it('supports setState during creator (pre-signal bootstrap)', () => {
    type State = { count: number; doubled: number };
    const store = createStore<State>((set, get) => {
      // setState during creator uses pre-signal raw set
      set({ count: 10 });
      // getState during creator uses pre-signal fallback
      const current = get();
      return {
        count: current.count,
        doubled: current.count * 2,
      };
    });

    expect(store.getState().count).toBe(10);
    expect(store.getState().doubled).toBe(20);
  });

  it('supports sliced stores', () => {
    type SetFn = (partial: Partial<State> | ((s: State) => Partial<State>)) => void;
    type _GetFn = () => State;

    type State = {
      count: number;
      increment: () => void;
      name: string;
      setName: (name: string) => void;
    };

    const createCountSlice = (set: SetFn) => ({
      count: 0,
      increment: () => {
        set((s) => ({ count: s.count + 1 }));
      },
    });

    const createNameSlice = (set: SetFn) => ({
      name: 'anon',
      setName: (name: string) => {
        set({ name });
      },
    });

    const store = createStore<State>((set, _get) => ({
      ...createCountSlice(set),
      ...createNameSlice(set),
    }));

    store.getState().increment();
    store.getState().setName('Alice');
    expect(store.getState().count).toBe(1);
    expect(store.getState().name).toBe('Alice');
  });
});
