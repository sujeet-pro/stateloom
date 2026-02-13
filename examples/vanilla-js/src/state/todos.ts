import { createStore } from '@stateloom/store';
import { logger } from '@stateloom/devtools';

type Todo = {
  readonly id: number;
  readonly text: string;
  readonly done: boolean;
};

type TodoState = {
  readonly items: readonly Todo[];
  readonly nextId: number;
  readonly add: (text: string) => void;
  readonly toggle: (id: number) => void;
  readonly remove: (id: number) => void;
};

const logMw = logger<TodoState>({ name: 'TodoStore', diff: true });

export const todoStore = createStore<TodoState>(
  (set, _get) => ({
    items: [],
    nextId: 1,
    add: (text: string) => {
      set((s) => ({
        items: [...s.items, { id: s.nextId, text, done: false }],
        nextId: s.nextId + 1,
      }));
    },
    toggle: (id: number) => {
      set((s) => ({
        items: s.items.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
      }));
    },
    remove: (id: number) => {
      set((s) => ({
        items: s.items.filter((t) => t.id !== id),
      }));
    },
  }),
  { middleware: [logMw] },
);
