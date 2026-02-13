import { createStore } from '@stateloom/store';
import { logger, devtools } from '@stateloom/devtools';
import { persist, memoryStorage } from '@stateloom/persist';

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

/**
 * Todo store with devtools, logger, and persist middleware.
 * Demonstrates: createStore, middleware composition, injectStore.
 */
export const todoStore = createStore<TodoState>(
  (set) => ({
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
  {
    middleware: [
      logger<TodoState>({ name: 'TodoStore', diff: true }),
      devtools<TodoState>({ name: 'TodoStore' }),
      persist<TodoState>({
        key: 'stateloom-angular-todos',
        storage: memoryStorage(),
        partialize: (s) => ({ items: s.items, nextId: s.nextId }),
      }),
    ],
  },
);
