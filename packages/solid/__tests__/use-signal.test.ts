import { describe, it, expect, vi } from 'vitest';
import { createRoot } from 'solid-js';
import { signal, computed, batch } from '@stateloom/core';
import { useSignal } from '../src/index.js';

describe('useSignal', () => {
  it('returns initial value', () => {
    createRoot((dispose) => {
      const s = signal(42);
      const value = useSignal(s);
      expect(value()).toBe(42);
      dispose();
    });
  });

  it('updates when signal changes', () => {
    createRoot((dispose) => {
      const s = signal(0);
      const value = useSignal(s);
      expect(value()).toBe(0);

      s.set(99);
      expect(value()).toBe(99);

      dispose();
    });
  });

  it('tracks multiple signal changes', () => {
    createRoot((dispose) => {
      const s = signal('hello');
      const value = useSignal(s);

      s.set('world');
      expect(value()).toBe('world');

      s.set('foo');
      expect(value()).toBe('foo');

      dispose();
    });
  });

  it('works with computed signals', () => {
    createRoot((dispose) => {
      const count = signal(3);
      const doubled = computed(() => count.get() * 2);
      const value = useSignal(doubled);

      expect(value()).toBe(6);

      count.set(10);
      expect(value()).toBe(20);

      dispose();
    });
  });

  it('unsubscribes on dispose', () => {
    let accessor: (() => number) | undefined;

    createRoot((dispose) => {
      const s = signal(0);
      accessor = useSignal(s);
      expect(accessor()).toBe(0);

      dispose();

      // After dispose, updates should not propagate
      s.set(100);
      expect(accessor()).toBe(0);
    });
  });

  it('handles undefined values', () => {
    createRoot((dispose) => {
      const s = signal<string | undefined>(undefined);
      const value = useSignal(s);

      expect(value()).toBeUndefined();

      s.set('hello');
      expect(value()).toBe('hello');

      s.set(undefined);
      expect(value()).toBeUndefined();

      dispose();
    });
  });

  it('handles null values', () => {
    createRoot((dispose) => {
      const s = signal<number | null>(null);
      const value = useSignal(s);

      expect(value()).toBeNull();

      s.set(42);
      expect(value()).toBe(42);

      s.set(null);
      expect(value()).toBeNull();

      dispose();
    });
  });

  it('handles object values', () => {
    createRoot((dispose) => {
      const s = signal({ count: 0 });
      const value = useSignal(s);

      expect(value()).toEqual({ count: 0 });

      s.set({ count: 5 });
      expect(value()).toEqual({ count: 5 });

      dispose();
    });
  });

  it('handles function-typed values safely', () => {
    createRoot((dispose) => {
      const fn1 = () => 'first';
      const fn2 = () => 'second';
      const s = signal<() => string>(fn1);
      const value = useSignal(s);

      expect(value()).toBe(fn1);

      s.set(fn2);
      expect(value()).toBe(fn2);

      dispose();
    });
  });

  it('handles rapid updates', () => {
    createRoot((dispose) => {
      const s = signal(0);
      const value = useSignal(s);

      for (let i = 1; i <= 100; i++) {
        s.set(i);
      }

      expect(value()).toBe(100);

      dispose();
    });
  });

  it('handles batched updates', () => {
    createRoot((dispose) => {
      const a = signal(1);
      const b = signal(2);
      const sum = computed(() => a.get() + b.get());
      const value = useSignal(sum);

      expect(value()).toBe(3);

      batch(() => {
        a.set(10);
        b.set(20);
      });

      expect(value()).toBe(30);

      dispose();
    });
  });

  it('works with array values', () => {
    createRoot((dispose) => {
      const s = signal<readonly number[]>([1, 2, 3]);
      const value = useSignal(s);

      expect(value()).toEqual([1, 2, 3]);

      s.set([4, 5]);
      expect(value()).toEqual([4, 5]);

      dispose();
    });
  });

  it('supports multiple accessors from the same signal', () => {
    createRoot((dispose) => {
      const s = signal(0);
      const v1 = useSignal(s);
      const v2 = useSignal(s);

      s.set(42);
      expect(v1()).toBe(42);
      expect(v2()).toBe(42);

      dispose();
    });
  });

  it('accepts any Subscribable<T>', () => {
    createRoot((dispose) => {
      const subscribable = {
        get: () => 'test',
        subscribe: vi.fn(() => () => {
          /* noop */
        }),
      };

      const value = useSignal(subscribable);
      expect(value()).toBe('test');
      expect(subscribable.subscribe).toHaveBeenCalledOnce();

      dispose();
    });
  });
});
