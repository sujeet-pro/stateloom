import { describe, it, expect, vi } from 'vitest';
import { signal, computed, effect, batch } from '../src/index.js';

describe('effect', () => {
  it('runs synchronously on creation', () => {
    const fn = vi.fn();
    effect(fn);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('tracks signal dependencies', async () => {
    const count = signal(0);
    const fn = vi.fn(() => {
      count.get();
      return undefined;
    });

    effect(fn);
    expect(fn).toHaveBeenCalledTimes(1);

    count.set(1);
    // Effect re-execution is scheduled via microtask
    await Promise.resolve();
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('tracks computed dependencies', async () => {
    const count = signal(0);
    const doubled = computed(() => count.get() * 2);
    const values: number[] = [];

    effect(() => {
      values.push(doubled.get());
      return undefined;
    });
    expect(values).toEqual([0]);

    count.set(5);
    await Promise.resolve();
    expect(values).toEqual([0, 10]);
  });

  it('calls cleanup before re-execution', async () => {
    const count = signal(0);
    const cleanup = vi.fn();

    effect(() => {
      count.get();
      return cleanup;
    });
    expect(cleanup).not.toHaveBeenCalled();

    count.set(1);
    await Promise.resolve();
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('calls cleanup on dispose', () => {
    const cleanup = vi.fn();
    const dispose = effect(() => cleanup);
    expect(cleanup).not.toHaveBeenCalled();

    dispose();
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('stops tracking after dispose', async () => {
    const count = signal(0);
    const fn = vi.fn(() => {
      count.get();
      return undefined;
    });

    const dispose = effect(fn);
    expect(fn).toHaveBeenCalledTimes(1);

    dispose();
    count.set(1);
    await Promise.resolve();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('dispose is idempotent', () => {
    const cleanup = vi.fn();
    const dispose = effect(() => cleanup);

    dispose();
    dispose();
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('handles effects that depend on multiple signals', async () => {
    const a = signal(1);
    const b = signal(2);
    const values: number[] = [];

    effect(() => {
      values.push(a.get() + b.get());
      return undefined;
    });
    expect(values).toEqual([3]);

    a.set(10);
    await Promise.resolve();
    expect(values).toEqual([3, 12]);

    b.set(20);
    await Promise.resolve();
    expect(values).toEqual([3, 12, 30]);
  });

  it('handles dynamic dependencies', async () => {
    const cond = signal(true);
    const a = signal('a');
    const b = signal('b');
    const values: string[] = [];

    effect(() => {
      values.push(cond.get() ? a.get() : b.get());
      return undefined;
    });
    expect(values).toEqual(['a']);

    // Changing b should not trigger effect (not tracking it)
    b.set('B');
    await Promise.resolve();
    expect(values).toEqual(['a']);

    // Switch to b branch
    cond.set(false);
    await Promise.resolve();
    expect(values).toEqual(['a', 'B']);

    // Now changing a should not trigger effect
    a.set('A');
    await Promise.resolve();
    expect(values).toEqual(['a', 'B']);

    // But changing b should
    b.set('BB');
    await Promise.resolve();
    expect(values).toEqual(['a', 'B', 'BB']);
  });

  it('handles errors in effect function', () => {
    const count = signal(0);
    expect(() => {
      effect(() => {
        count.get();
        throw new Error('test error');
      });
    }).toThrow('test error');
  });

  it('runs effects in batch at batch end', () => {
    const count = signal(0);
    const values: number[] = [];

    effect(() => {
      values.push(count.get());
      return undefined;
    });
    expect(values).toEqual([0]);

    batch(() => {
      count.set(1);
      count.set(2);
      count.set(3);
      // Effect should not have run yet
      expect(values).toEqual([0]);
    });

    // After batch, effect runs once with final value
    expect(values).toEqual([0, 3]);
  });

  it('exercises MAYBE_DIRTY path when computed dependency does not actually change value', async () => {
    const count = signal(0);
    // Computed that clamps to 10, so values above 10 produce the same output
    const clamped = computed(() => Math.min(count.get(), 10));
    const values: number[] = [];

    effect(() => {
      values.push(clamped.get());
      return undefined;
    });
    expect(values).toEqual([0]);

    // Change count to 5 — clamped changes from 0 to 5, effect runs
    count.set(5);
    await Promise.resolve();
    expect(values).toEqual([0, 5]);

    // Change count to 10 — clamped changes from 5 to 10, effect runs
    count.set(10);
    await Promise.resolve();
    expect(values).toEqual([0, 5, 10]);

    // Change count to 20 — clamped stays at 10 (MAYBE_DIRTY -> sources checked -> computed refreshed -> same value)
    count.set(20);
    await Promise.resolve();
    // Effect should skip because clamped's value didn't change
    expect(values).toEqual([0, 5, 10]);
  });

  it('handles effect with reordered dependencies', async () => {
    const cond = signal(true);
    const a = signal('A');
    const b = signal('B');
    const values: string[] = [];

    // When cond is true: reads cond, a, b
    // When cond is false: reads cond, b, a (reordered)
    effect(() => {
      if (cond.get()) {
        values.push(`${a.get()}-${b.get()}`);
      } else {
        values.push(`${b.get()}-${a.get()}`);
      }
      return undefined;
    });
    expect(values).toEqual(['A-B']);

    // Reorder dependencies by flipping cond
    cond.set(false);
    await Promise.resolve();
    expect(values).toEqual(['A-B', 'B-A']);

    // Now a change should still be tracked (even though its position changed)
    a.set('X');
    await Promise.resolve();
    expect(values).toEqual(['A-B', 'B-A', 'B-X']);
  });

  it('handles dispose during batch', () => {
    const count = signal(0);
    const fn = vi.fn(() => {
      count.get();
      return undefined;
    });

    const dispose = effect(fn);
    expect(fn).toHaveBeenCalledTimes(1);

    batch(() => {
      count.set(1);
      // Dispose while batch is in progress
      dispose();
    });

    // Effect should not have run again after dispose
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('handles effects that schedule more effects during flush', async () => {
    const a = signal(0);
    const b = signal(0);
    const order: string[] = [];

    // Effect 1 reads a and sets b
    effect(() => {
      const val = a.get();
      if (val > 0) {
        b.set(val * 10);
      }
      order.push(`effect1:${String(val)}`);
      return undefined;
    });

    // Effect 2 reads b
    effect(() => {
      order.push(`effect2:${String(b.get())}`);
      return undefined;
    });

    order.length = 0;

    a.set(1);
    await Promise.resolve();
    // effect1 runs (a=1, sets b=10), then effect2 runs (b=10)
    expect(order).toContain('effect1:1');
    expect(order).toContain('effect2:10');
  });
});
