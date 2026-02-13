import { describe, it, expect, vi } from 'vitest';
import { signal, computed, effect, batch } from '../src/index.js';
import {
  isBatching,
  scheduleEffect,
  queueNotification,
  DIRTY,
  NOTIFIED,
  DISPOSED,
} from '../src/graph.js';
import type { RunnableConsumer } from '../src/graph.js';

describe('graph internals', () => {
  describe('isBatching', () => {
    it('returns false outside a batch', () => {
      expect(isBatching()).toBe(false);
    });

    it('returns true inside a batch', () => {
      batch(() => {
        expect(isBatching()).toBe(true);
      });
    });

    it('returns false after batch completes', () => {
      batch(() => {
        // inside
      });
      expect(isBatching()).toBe(false);
    });
  });

  describe('queueNotification', () => {
    it('executes immediately outside a batch', () => {
      const fn = vi.fn();
      queueNotification(fn);
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('defers execution inside a batch', () => {
      const fn = vi.fn();
      batch(() => {
        queueNotification(fn);
        expect(fn).not.toHaveBeenCalled();
      });
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });

  describe('scheduleEffect', () => {
    it('skips effects that are already NOTIFIED', () => {
      const fn = vi.fn();
      const consumer: RunnableConsumer = {
        firstDep: undefined,
        lastDep: undefined,
        flags: DIRTY | NOTIFIED,
        notify: vi.fn(),
        run: fn,
      };

      scheduleEffect(consumer);
      // Should be a no-op since NOTIFIED is already set
      expect(fn).not.toHaveBeenCalled();
    });

    it('skips disposed effects', () => {
      const fn = vi.fn();
      const consumer: RunnableConsumer = {
        firstDep: undefined,
        lastDep: undefined,
        flags: DIRTY | DISPOSED,
        notify: vi.fn(),
        run: fn,
      };

      scheduleEffect(consumer);
      expect(fn).not.toHaveBeenCalled();
    });

    it('schedules via microtask when outside a batch', async () => {
      const fn = vi.fn();
      const consumer: RunnableConsumer = {
        firstDep: undefined,
        lastDep: undefined,
        flags: DIRTY,
        notify: vi.fn(),
        run() {
          fn();
          this.flags &= ~NOTIFIED;
        },
      };

      scheduleEffect(consumer);
      // Not yet executed (queued via microtask)
      expect(fn).not.toHaveBeenCalled();

      // Wait for microtask
      await Promise.resolve();
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });

  describe('link recycling (slow path)', () => {
    it('handles reordered dependency access in computed', () => {
      const a = signal(1);
      const b = signal(2);
      const c = signal(3);
      const order = signal(true);

      // When order is true: reads a, b, c (in order)
      // When order is false: reads c, a, b (reordered — triggers slow path search)
      const fn = vi.fn(() => {
        if (order.get()) {
          return a.get() + b.get() + c.get();
        }
        return c.get() + a.get() + b.get();
      });
      const comp = computed(fn);

      expect(comp.get()).toBe(6);
      expect(fn).toHaveBeenCalledTimes(1);

      // Flip order — reorders dependency access pattern
      order.set(false);
      expect(comp.get()).toBe(6); // Same value, different access order
      expect(fn).toHaveBeenCalledTimes(2);

      // Dependencies should still be tracked correctly after reorder
      a.set(10);
      expect(comp.get()).toBe(15); // 3 + 10 + 2
      expect(fn).toHaveBeenCalledTimes(3);
    });
  });

  describe('effect clean state', () => {
    it('does not re-run an effect that is already CLEAN', async () => {
      const count = signal(0);
      const fn = vi.fn(() => {
        count.get();
        return undefined;
      });

      effect(fn);
      expect(fn).toHaveBeenCalledTimes(1);

      // Reading the signal without changing it should not re-run the effect
      count.get();
      await Promise.resolve();
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });
});
