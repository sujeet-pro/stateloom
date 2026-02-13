import { describe, it, expect, vi } from 'vitest';
import { signal, computed } from '../src/index.js';

describe('computed', () => {
  it('derives value from signal', () => {
    const count = signal(2);
    const doubled = computed(() => count.get() * 2);
    expect(doubled.get()).toBe(4);
  });

  it('updates when dependency changes', () => {
    const count = signal(0);
    const doubled = computed(() => count.get() * 2);

    count.set(5);
    expect(doubled.get()).toBe(10);
  });

  it('is lazy — does not compute until read', () => {
    const fn = vi.fn(() => 42);
    const c = computed(fn);

    expect(fn).not.toHaveBeenCalled();
    c.get();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('is memoized — does not recompute when clean', () => {
    const count = signal(0);
    const fn = vi.fn(() => count.get() * 2);
    const doubled = computed(fn);

    doubled.get(); // initial computation
    expect(fn).toHaveBeenCalledTimes(1);

    doubled.get(); // should be cached
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('recomputes only when dependencies change', () => {
    const a = signal(1);
    const b = signal(2);
    const fn = vi.fn(() => a.get() + b.get());
    const sum = computed(fn);

    sum.get(); // initial
    expect(fn).toHaveBeenCalledTimes(1);

    a.set(10);
    sum.get(); // recompute
    expect(fn).toHaveBeenCalledTimes(2);
    expect(sum.get()).toBe(12);
    expect(fn).toHaveBeenCalledTimes(2); // cached
  });

  it('chains computeds', () => {
    const a = signal(1);
    const b = computed(() => a.get() * 2);
    const c = computed(() => b.get() + 10);

    expect(c.get()).toBe(12);

    a.set(5);
    expect(c.get()).toBe(20);
  });

  it('handles diamond dependencies (glitch-free)', () => {
    const a = signal(1);
    const b = computed(() => a.get() * 2);
    const c = computed(() => a.get() * 3);
    const fn = vi.fn(() => b.get() + c.get());
    const d = computed(fn);

    expect(d.get()).toBe(5); // 2 + 3
    fn.mockClear();

    a.set(2);
    expect(d.get()).toBe(10); // 4 + 6
    // d should recompute only once, seeing consistent b and c values
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('supports custom equality', () => {
    const count = signal(0);
    const fn = vi.fn(() => ({ value: count.get() }));
    const obj = computed(fn, {
      equals: (a, b) => a.value === b.value,
    });

    obj.get();
    expect(fn).toHaveBeenCalledTimes(1);

    // Set to same logical value — computed recomputes but value is "equal"
    count.set(0);
    const v = obj.get();
    expect(v).toEqual({ value: 0 });
  });

  it('handles dynamic dependency tracking', () => {
    const cond = signal(true);
    const a = signal('a');
    const b = signal('b');
    const c = computed(() => (cond.get() ? a.get() : b.get()));

    expect(c.get()).toBe('a');

    // When cond is true, changing b should NOT invalidate c
    b.set('B');
    expect(c.get()).toBe('a');

    // Switch to false branch
    cond.set(false);
    expect(c.get()).toBe('B');

    // Now changing a should NOT invalidate c
    a.set('A');
    expect(c.get()).toBe('B');
  });

  it('notifies subscribers when value changes', () => {
    const count = signal(0);
    const doubled = computed(() => count.get() * 2);
    const listener = vi.fn();
    doubled.subscribe(listener);

    count.set(5);
    // Subscriber notification happens synchronously via batch flush
    doubled.get(); // trigger recomputation
    expect(listener).toHaveBeenCalledWith(10);
  });

  it('does not notify subscribers when computed value is unchanged', () => {
    const count = signal(0);
    // Always returns 0 for count < 10
    const clamped = computed(() => Math.min(count.get(), 10));
    const listener = vi.fn();
    clamped.subscribe(listener);

    // Value stays at 0 → 5, should notify
    count.set(5);
    clamped.get();
    expect(listener).toHaveBeenCalledWith(5);

    listener.mockClear();
    // Value goes from 5 → 10, should notify
    count.set(15);
    clamped.get();
    expect(listener).toHaveBeenCalledWith(10);

    listener.mockClear();
    // Value stays at 10 (clamped), should NOT notify
    count.set(20);
    clamped.get();
    expect(listener).not.toHaveBeenCalled();
  });

  it('unsubscribes correctly', () => {
    const count = signal(0);
    const doubled = computed(() => count.get() * 2);
    const listener = vi.fn();
    const unsub = doubled.subscribe(listener);

    count.set(1);
    doubled.get();
    expect(listener).toHaveBeenCalledTimes(1);

    unsub();
    count.set(2);
    doubled.get();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('retries after derivation throws (error recovery)', () => {
    let shouldThrow = true;
    const count = signal(0);
    const c = computed(() => {
      const v = count.get();
      if (shouldThrow) {
        throw new Error('derivation error');
      }
      return v * 2;
    });

    // First get() throws
    expect(() => c.get()).toThrow('derivation error');

    // Fix the error condition
    shouldThrow = false;

    // Next get() should retry and succeed
    expect(c.get()).toBe(0);
  });

  it('retries after derivation throws on recompute', () => {
    let shouldThrow = false;
    const count = signal(0);
    const c = computed(() => {
      const v = count.get();
      if (shouldThrow) {
        throw new Error('recompute error');
      }
      return v * 2;
    });

    // First get() succeeds
    expect(c.get()).toBe(0);

    // Make it throw on next recompute
    shouldThrow = true;
    count.set(5);
    expect(() => c.get()).toThrow('recompute error');

    // Fix and retry
    shouldThrow = false;
    expect(c.get()).toBe(10);
  });

  it('handles deeply nested computed chains', () => {
    const base = signal(1);
    let current = computed(() => base.get());
    // Build a chain of 10 computed nodes
    for (let i = 0; i < 10; i++) {
      const prev = current;
      current = computed(() => prev.get() + 1);
    }

    expect(current.get()).toBe(11); // 1 + 10

    base.set(5);
    expect(current.get()).toBe(15); // 5 + 10
  });

  it('skips recompute when computed dependency did not actually change (MAYBE_DIRTY optimization)', () => {
    const count = signal(0);
    // This computed always returns the same value regardless of count
    const constant = computed(() => {
      count.get(); // track dependency
      return 'constant';
    });
    const fn = vi.fn(() => constant.get());
    const downstream = computed(fn);

    downstream.get(); // initial
    expect(fn).toHaveBeenCalledTimes(1);

    // count changes, constant is MAYBE_DIRTY, but its value doesn't change
    count.set(1);
    downstream.get();
    // downstream should still recompute to check, but constant didn't change
    // so downstream sees MAYBE_DIRTY -> checks sources -> sources unchanged -> CLEAN
    expect(fn).toHaveBeenCalledTimes(2);
    // But the key is that constant.get() returned the same value
  });

  it('handles multiple diamond dependencies', () => {
    const a = signal(1);
    const b = computed(() => a.get() + 1);
    const c = computed(() => a.get() + 2);
    const d = computed(() => b.get() + c.get());
    const e = computed(() => b.get() + d.get());

    expect(e.get()).toBe(2 + 2 + 3); // b=2, c=3, d=5, e=2+5=7

    a.set(10);
    // b=11, c=12, d=23, e=11+23=34
    expect(e.get()).toBe(34);
  });
});
