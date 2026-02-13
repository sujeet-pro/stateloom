import { describe, it, expect, vi } from 'vitest';
import { signal, computed, effect, batch } from '../src/index.js';

describe('batch', () => {
  it('defers subscriber notifications until batch completes', () => {
    const s = signal(0);
    const listener = vi.fn();
    s.subscribe(listener);

    batch(() => {
      s.set(1);
      s.set(2);
      expect(listener).not.toHaveBeenCalled();
    });

    // Subscriber called once with final value
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(2);
  });

  it('defers effect execution until batch completes', () => {
    const firstName = signal('Alice');
    const lastName = signal('Smith');
    const values: string[] = [];

    effect(() => {
      values.push(`${firstName.get()} ${lastName.get()}`);
      return undefined;
    });
    expect(values).toEqual(['Alice Smith']);

    batch(() => {
      firstName.set('Bob');
      lastName.set('Jones');
      // Effect should not have run mid-batch
      expect(values).toEqual(['Alice Smith']);
    });

    // Effect ran once with consistent final state
    expect(values).toEqual(['Alice Smith', 'Bob Jones']);
  });

  it('allows reading new values inside batch', () => {
    const s = signal(0);

    batch(() => {
      s.set(42);
      expect(s.get()).toBe(42);
    });
  });

  it('supports nested batches', () => {
    const s = signal(0);
    const listener = vi.fn();
    s.subscribe(listener);

    batch(() => {
      s.set(1);
      batch(() => {
        s.set(2);
        expect(listener).not.toHaveBeenCalled();
      });
      // Inner batch ended but outer hasn't — still no notification
      expect(listener).not.toHaveBeenCalled();
      s.set(3);
    });

    // Only the outermost batch triggers notification
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(3);
  });

  it('handles errors in batch — still flushes', () => {
    const s = signal(0);
    const listener = vi.fn();
    s.subscribe(listener);

    expect(() => {
      batch(() => {
        s.set(1);
        throw new Error('batch error');
      });
    }).toThrow('batch error');

    // Batch should have flushed despite error
    expect(listener).toHaveBeenCalledWith(1);
  });

  it('batches computed subscriber notifications', () => {
    const a = signal(1);
    const b = signal(2);
    const sum = computed(() => a.get() + b.get());
    const listener = vi.fn();
    sum.subscribe(listener);

    batch(() => {
      a.set(10);
      b.set(20);
    });

    // sum recomputed once on read after batch
    sum.get();
    expect(sum.get()).toBe(30);
  });

  it('flushes notifications added during notification processing', () => {
    const a = signal(0);
    const b = signal(0);
    const order: string[] = [];

    // Subscriber on a that sets b (triggers b subscriber during flush)
    a.subscribe((v) => {
      order.push(`a:${String(v)}`);
      if (v === 1) {
        b.set(10);
      }
    });

    b.subscribe((v) => {
      order.push(`b:${String(v)}`);
    });

    batch(() => {
      a.set(1);
    });

    expect(order).toContain('a:1');
    expect(order).toContain('b:10');
  });

  it('handles deeply nested batches', () => {
    const s = signal(0);
    const listener = vi.fn();
    s.subscribe(listener);

    batch(() => {
      batch(() => {
        batch(() => {
          s.set(1);
          expect(listener).not.toHaveBeenCalled();
        });
        expect(listener).not.toHaveBeenCalled();
      });
      expect(listener).not.toHaveBeenCalled();
    });

    // Only after outermost batch
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(1);
  });
});
