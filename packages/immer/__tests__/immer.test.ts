import { describe, it, expect } from 'vitest';
import { expectTypeOf } from 'vitest';
import { createStore } from '@stateloom/store';
import type { Middleware, StateCreator } from '@stateloom/store';
import { immer, produceState } from '../src/index.js';
import type { ImmerSetStateFn, ImmerStateCreator, StateLike } from '../src/index.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type CounterState = {
  count: number;
  increment: () => void;
  reset: () => void;
};

function setup() {
  const store = createStore<CounterState>(
    immer((set, _get) => ({
      count: 0,
      increment: () => {
        set((draft) => {
          draft.count++;
        });
      },
      reset: () => {
        set({ count: 0 });
      },
    })),
  );
  return { store };
}

type TodoState = {
  todos: { text: string; done: boolean }[];
  addTodo: (text: string) => void;
  toggleTodo: (index: number) => void;
};

function setupTodos() {
  const store = createStore<TodoState>(
    immer((set) => ({
      todos: [],
      addTodo: (text: string) => {
        set((draft) => {
          draft.todos.push({ text, done: false });
        });
      },
      toggleTodo: (index: number) => {
        set((draft) => {
          const todo = draft.todos[index];
          if (todo) {
            todo.done = !todo.done;
          }
        });
      },
    })),
  );
  return { store };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('immer', () => {
  // --- Basic draft mutation ---

  it('applies draft mutations via set()', () => {
    const { store } = setup();
    store.getState().increment();
    expect(store.getState().count).toBe(1);
  });

  it('supports multiple sequential draft mutations', () => {
    const { store } = setup();
    store.getState().increment();
    store.getState().increment();
    store.getState().increment();
    expect(store.getState().count).toBe(3);
  });

  // --- Nested objects ---

  it('handles nested object mutations', () => {
    const { store } = setupTodos();
    store.getState().addTodo('first');
    store.getState().addTodo('second');

    expect(store.getState().todos).toEqual([
      { text: 'first', done: false },
      { text: 'second', done: false },
    ]);
  });

  it('handles array index mutations', () => {
    const { store } = setupTodos();
    store.getState().addTodo('task');
    store.getState().toggleTodo(0);

    expect(store.getState().todos[0]).toEqual({ text: 'task', done: true });
  });

  // --- Plain partial passthrough ---

  it('passes plain partials through without produce overhead', () => {
    const { store } = setup();
    store.getState().increment(); // count: 1
    store.getState().reset(); // uses plain partial { count: 0 }
    expect(store.getState().count).toBe(0);
  });

  it('handles plain partial via setState directly', () => {
    type PartialState = { count: number; name: string };

    const store = createStore<PartialState>(
      immer((_set) => ({
        count: 0,
        name: 'test',
      })),
    );

    store.setState({ count: 42 });
    expect(store.getState().count).toBe(42);
    expect(store.getState().name).toBe('test');
  });

  // --- Structural sharing ---

  it('does not mutate the original state', () => {
    const { store } = setup();
    const original = store.getState();
    store.getState().increment();
    const updated = store.getState();

    expect(original.count).toBe(0);
    expect(updated.count).toBe(1);
    expect(original).not.toBe(updated);
  });

  it('preserves references for unchanged nested values', () => {
    type NestedState = {
      user: { name: string };
      settings: { theme: string };
      updateUser: (name: string) => void;
    };

    const store = createStore<NestedState>(
      immer((set) => ({
        user: { name: 'Alice' },
        settings: { theme: 'dark' },
        updateUser: (name: string) => {
          set((draft) => {
            draft.user.name = name;
          });
        },
      })),
    );

    const settingsBefore = store.getState().settings;
    store.getState().updateUser('Bob');
    const settingsAfter = store.getState().settings;

    // Immer's produce returns a new frozen object, but store's Object.assign
    // creates a fresh copy. The settings object itself should still be the
    // same reference since it wasn't modified in the draft.
    expect(settingsAfter).toBe(settingsBefore);
    expect(store.getState().user.name).toBe('Bob');
  });

  // --- get() returns current state ---

  it('get() inside creator returns current state', () => {
    type DoubleState = { count: number; double: () => void };

    const store = createStore<DoubleState>(
      immer((set, get) => ({
        count: 0,
        double: () => {
          set((draft) => {
            draft.count = get().count * 2;
          });
        },
      })),
    );

    store.setState({ count: 5 });
    store.getState().double();
    expect(store.getState().count).toBe(10);
  });

  // --- Integration with middleware ---

  it('works with middleware array', () => {
    const log: { prev: number; next: number }[] = [];

    const logger: Middleware<CounterState> = {
      name: 'logger',
      onSet: (api, next, partial) => {
        const prev = api.getState().count;
        next(partial);
        const nextCount = api.getState().count;
        log.push({ prev, next: nextCount });
      },
    };

    const store = createStore<CounterState>(
      immer((set) => ({
        count: 0,
        increment: () => {
          set((draft) => {
            draft.count++;
          });
        },
        reset: () => {
          set({ count: 0 });
        },
      })),
      { middleware: [logger] },
    );

    store.getState().increment();
    store.getState().increment();

    expect(log).toEqual([
      { prev: 0, next: 1 },
      { prev: 1, next: 2 },
    ]);
  });

  it('works with multiple middleware in the chain', () => {
    const setLog: number[] = [];

    const tracker: Middleware<CounterState> = {
      name: 'tracker',
      onSet: (api, next, partial) => {
        next(partial);
        setLog.push(api.getState().count);
      },
    };

    const guard: Middleware<CounterState> = {
      name: 'guard',
      onSet: (api, next, partial) => {
        // Allow all updates through
        next(partial);
      },
    };

    const store = createStore<CounterState>(
      immer((set) => ({
        count: 0,
        increment: () => {
          set((draft) => {
            draft.count++;
          });
        },
        reset: () => {
          set({ count: 0 });
        },
      })),
      { middleware: [tracker, guard] },
    );

    store.getState().increment();
    store.getState().increment();
    store.getState().reset();

    expect(setLog).toEqual([1, 2, 0]);
  });

  // --- Edge cases ---

  it('handles empty draft recipe (no-op)', () => {
    type NoopState = { count: number; noop: () => void };

    const store = createStore<NoopState>(
      immer((set) => ({
        count: 0,
        noop: () => {
          set(() => {
            /* no changes */
          });
        },
      })),
    );

    const _before = store.getState();
    store.getState().noop();
    // Immer may or may not return the same reference for no-op,
    // but the state values should be unchanged
    expect(store.getState().count).toBe(0);
  });

  it('handles frozen output from produce correctly', () => {
    type ItemsState = { items: string[]; add: (item: string) => void };

    const store = createStore<ItemsState>(
      immer((set) => ({
        items: [] as string[],
        add: (item: string) => {
          set((draft) => {
            draft.items.push(item);
          });
        },
      })),
    );

    store.getState().add('one');
    store.getState().add('two');

    // Store should work fine despite Immer returning frozen objects
    expect(store.getState().items).toEqual(['one', 'two']);
  });

  it('returns the correct initial state from creator', () => {
    type AbcState = { a: number; b: string; c: boolean };

    const store = createStore<AbcState>(
      immer((_set) => ({
        a: 1,
        b: 'hello',
        c: true,
      })),
    );

    expect(store.getState()).toEqual({ a: 1, b: 'hello', c: true });
    expect(store.getInitialState()).toEqual({ a: 1, b: 'hello', c: true });
  });
});

// ---------------------------------------------------------------------------
// produceState
// ---------------------------------------------------------------------------

describe('produceState', () => {
  it('applies a draft mutation to an external store', () => {
    type ItemCountState = { items: string[]; count: number };

    const store = createStore<ItemCountState>((_set) => ({
      items: [] as string[],
      count: 0,
    }));

    produceState(store, (draft) => {
      draft.items.push('new item');
      draft.count++;
    });

    expect(store.getState().items).toEqual(['new item']);
    expect(store.getState().count).toBe(1);
  });

  it('goes through the middleware chain', () => {
    const log: number[] = [];

    const logger: Middleware<{ count: number }> = {
      name: 'logger',
      onSet: (api, next, partial) => {
        next(partial);
        log.push(api.getState().count);
      },
    };

    const store = createStore<{ count: number }>((_set) => ({ count: 0 }), {
      middleware: [logger],
    });

    produceState(store, (draft) => {
      draft.count = 42;
    });
    expect(log).toEqual([42]);
  });

  it('works with any StateLike object', () => {
    let state = { count: 0 };

    const fakeLike: StateLike<{ count: number }> = {
      getState: () => state,
      setState: (partial) => {
        const resolved = typeof partial === 'function' ? partial(state) : partial;
        state = { ...state, ...resolved };
      },
    };

    produceState(fakeLike, (draft) => {
      draft.count = 99;
    });
    expect(state.count).toBe(99);
  });

  it('handles nested mutations', () => {
    type NestedUserState = { user: { name: string; scores: number[] } };

    const store = createStore<NestedUserState>((_set) => ({
      user: { name: 'Alice', scores: [10, 20] },
    }));

    produceState(store, (draft) => {
      draft.user.name = 'Bob';
      draft.user.scores.push(30);
    });

    expect(store.getState().user.name).toBe('Bob');
    expect(store.getState().user.scores).toEqual([10, 20, 30]);
  });
});

// ---------------------------------------------------------------------------
// Type tests
// ---------------------------------------------------------------------------

describe('type compatibility', () => {
  it('immer returns a StateCreator<T>', () => {
    const creator = immer<CounterState>((set, _get) => ({
      count: 0,
      increment: () => {
        set((draft) => {
          draft.count++;
        });
      },
      reset: () => {
        set({ count: 0 });
      },
    }));

    expectTypeOf(creator).toExtend<StateCreator<CounterState>>();
  });

  it('ImmerSetStateFn accepts Partial<T> and draft updater', () => {
    expectTypeOf<ImmerSetStateFn<{ count: number }>>().toBeCallableWith({ count: 1 });
    expectTypeOf<ImmerSetStateFn<{ count: number }>>().toBeCallableWith(
      (draft: { count: number }) => {
        draft.count++;
      },
    );
  });

  it('ImmerStateCreator is a function of (set, get) => T', () => {
    expectTypeOf<ImmerStateCreator<{ count: number }>>().toBeFunction();
  });

  it('StateLike is structurally compatible with StoreApi', () => {
    const store = createStore<{ count: number }>((_set) => ({ count: 0 }));
    expectTypeOf(store).toExtend<StateLike<{ count: number }>>();
  });
});
