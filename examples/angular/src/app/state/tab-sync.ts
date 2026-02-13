import { createStore } from '@stateloom/store';
import { broadcast } from '@stateloom/tab-sync';

type SharedState = {
  readonly theme: 'light' | 'dark';
  readonly count: number;
  readonly setTheme: (theme: 'light' | 'dark') => void;
  readonly increment: () => void;
  readonly decrement: () => void;
};

/**
 * Store with cross-tab sync via BroadcastChannel.
 * Demonstrates: broadcast middleware, filter option, conflict resolution.
 * Open this page in multiple tabs to see state sync in real time.
 */
export const sharedStore = createStore<SharedState>(
  (set) => ({
    theme: 'light',
    count: 0,
    setTheme: (theme: 'light' | 'dark') => {
      set({ theme });
    },
    increment: () => {
      set((s) => ({ count: s.count + 1 }));
    },
    decrement: () => {
      set((s) => ({ count: s.count - 1 }));
    },
  }),
  {
    middleware: [
      broadcast<SharedState>({
        channel: 'stateloom-angular-tab-sync',
        filter: (state) => ({ theme: state.theme, count: state.count }),
        conflictResolution: 'last-write-wins',
      }),
    ],
  },
);
