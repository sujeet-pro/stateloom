import { createStore } from '@stateloom/store';
import { devtools } from '@stateloom/devtools';
import { persist, memoryStorage } from '@stateloom/persist';
import { toReadable } from '@stateloom/svelte';

type Todo = {
  id: number;
  text: string;
  done: boolean;
};

type TodoState = {
  todos: Todo[];
  nextId: number;
  filter: 'all' | 'active' | 'completed';
  addTodo: (text: string) => void;
  toggleTodo: (id: number) => void;
  removeTodo: (id: number) => void;
  setFilter: (filter: TodoState['filter']) => void;
};

const persistMw = persist<TodoState>({
  key: 'stateloom-svelte-todos',
  storage: memoryStorage(),
  partialize: (s) =>
    ({
      todos: s.todos,
      nextId: s.nextId,
      filter: s.filter,
    }) as Partial<TodoState>,
});

const devtoolsMw = devtools<TodoState>({ name: 'TodoStore' });

export const todoStore = createStore<TodoState>(
  (set) => ({
    todos: [],
    nextId: 1,
    filter: 'all',

    addTodo: (text: string) => {
      set((s) => ({
        todos: [...s.todos, { id: s.nextId, text, done: false }],
        nextId: s.nextId + 1,
      }));
    },

    toggleTodo: (id: number) => {
      set((s) => ({
        todos: s.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
      }));
    },

    removeTodo: (id: number) => {
      set((s) => ({
        todos: s.todos.filter((t) => t.id !== id),
      }));
    },

    setFilter: (filter: TodoState['filter']) => {
      set({ filter });
    },
  }),
  { middleware: [devtoolsMw, persistMw] },
);

// Svelte readable store for $-syntax
export const todoState$ = toReadable(todoStore);
