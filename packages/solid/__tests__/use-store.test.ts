import { describe, it, expect, vi } from 'vitest';
import { createRoot } from 'solid-js';
import { signal } from '@stateloom/core';
import type { Subscribable } from '@stateloom/core';
import { useStore } from '../src/index.js';

describe('useStore', () => {
  describe('without selector', () => {
    it('returns initial full state', () => {
      createRoot((dispose) => {
        const s = signal({ count: 0, name: 'test' });
        const state = useStore(s);

        expect(state()).toEqual({ count: 0, name: 'test' });

        dispose();
      });
    });

    it('updates when state changes', () => {
      createRoot((dispose) => {
        const s = signal({ count: 0 });
        const state = useStore(s);

        s.set({ count: 5 });
        expect(state()).toEqual({ count: 5 });

        dispose();
      });
    });

    it('cleans up on dispose', () => {
      let accessor: (() => { count: number }) | undefined;

      createRoot((dispose) => {
        const s = signal({ count: 0 });
        accessor = useStore(s);

        dispose();

        s.set({ count: 100 });
        expect(accessor()).toEqual({ count: 0 });
      });
    });
  });

  describe('with selector', () => {
    it('returns selected slice', () => {
      createRoot((dispose) => {
        const s = signal({ count: 0, name: 'Alice' });
        const count = useStore(s, (state) => state.count);

        expect(count()).toBe(0);

        dispose();
      });
    });

    it('updates when selected value changes', () => {
      createRoot((dispose) => {
        const s = signal({ count: 0, name: 'Alice' });
        const count = useStore(s, (state) => state.count);

        s.set({ count: 5, name: 'Alice' });
        expect(count()).toBe(5);

        dispose();
      });
    });

    it('skips update when selector result is unchanged', () => {
      createRoot((dispose) => {
        const s = signal({ count: 0, name: 'Alice' });
        const count = useStore(s, (state) => state.count);

        // Change name but not count
        s.set({ count: 0, name: 'Bob' });
        expect(count()).toBe(0);

        dispose();
      });
    });

    it('handles primitive selectors', () => {
      createRoot((dispose) => {
        const s = signal({ items: [1, 2, 3] });
        const length = useStore(s, (state) => state.items.length);

        expect(length()).toBe(3);

        s.set({ items: [1, 2, 3, 4] });
        expect(length()).toBe(4);

        dispose();
      });
    });

    it('handles object selectors with default equality', () => {
      createRoot((dispose) => {
        const items1 = [1, 2];
        const items2 = [3, 4];
        const s = signal({ items: items1, name: 'test' });
        const items = useStore(s, (state) => state.items);

        expect(items()).toBe(items1);

        // Same items reference, different name — Object.is says same
        s.set({ items: items1, name: 'changed' });
        expect(items()).toBe(items1);

        // Different items reference — Object.is says different
        s.set({ items: items2, name: 'changed' });
        expect(items()).toBe(items2);

        dispose();
      });
    });
  });

  describe('with custom equality', () => {
    it('uses custom equals function', () => {
      createRoot((dispose) => {
        const s = signal({ items: [1, 2, 3] });
        const items = useStore(
          s,
          (state) => state.items,
          (a, b) => a.length === b.length,
        );

        expect(items()).toEqual([1, 2, 3]);

        // Same length, different items — custom equality says same
        s.set({ items: [4, 5, 6] });
        expect(items()).toEqual([1, 2, 3]);

        // Different length — custom equality says different
        s.set({ items: [1, 2] });
        expect(items()).toEqual([1, 2]);

        dispose();
      });
    });
  });

  describe('with raw Subscribable', () => {
    it('works with a plain Subscribable object', () => {
      createRoot((dispose) => {
        let currentValue = { x: 1, y: 2 };
        let listener: ((value: { x: number; y: number }) => void) | undefined;

        const subscribable: Subscribable<{ x: number; y: number }> = {
          get: () => currentValue,
          subscribe: (cb) => {
            listener = cb;
            return () => {
              listener = undefined;
            };
          },
        };

        const x = useStore(subscribable, (v) => v.x);
        expect(x()).toBe(1);

        // Simulate state change
        currentValue = { x: 10, y: 2 };
        listener?.(currentValue);
        expect(x()).toBe(10);

        dispose();
      });
    });

    it('full state from plain Subscribable', () => {
      createRoot((dispose) => {
        const subscribable: Subscribable<string> = {
          get: () => 'initial',
          subscribe: vi.fn(() => () => {
            /* noop */
          }),
        };

        const value = useStore(subscribable);
        expect(value()).toBe('initial');
        // eslint-disable-next-line @typescript-eslint/unbound-method
        expect(subscribable.subscribe).toHaveBeenCalledOnce();

        dispose();
      });
    });
  });
});
