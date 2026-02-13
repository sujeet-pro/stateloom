import { describe, it, expect, vi } from 'vitest';
import { atom, derived } from '../src/index.js';

describe('derived', () => {
  it('computes value from a single dependency', () => {
    const count = atom(0);
    const doubled = derived((get) => get(count) * 2);

    expect(doubled.get()).toBe(0);
    count.set(5);
    expect(doubled.get()).toBe(10);
  });

  it('computes value from multiple dependencies', () => {
    const first = atom('Alice');
    const last = atom('Smith');
    const full = derived((get) => `${get(first)} ${get(last)}`);

    expect(full.get()).toBe('Alice Smith');

    first.set('Bob');
    expect(full.get()).toBe('Bob Smith');

    last.set('Jones');
    expect(full.get()).toBe('Bob Jones');
  });

  it('is read-only (no set method)', () => {
    const count = atom(0);
    const doubled = derived((get) => get(count) * 2);

    expect(doubled).not.toHaveProperty('set');
    expect(doubled).not.toHaveProperty('update');
  });

  it('supports subscriptions', () => {
    const count = atom(0);
    const doubled = derived((get) => get(count) * 2);
    const listener = vi.fn();
    doubled.subscribe(listener);

    count.set(5);
    expect(listener).toHaveBeenCalledWith(10);
  });

  it('does not recompute when dependency value is unchanged', () => {
    const count = atom(0);
    let computeCount = 0;
    const doubled = derived((get) => {
      computeCount++;
      return get(count) * 2;
    });

    doubled.get(); // initial compute
    expect(computeCount).toBe(1);

    doubled.get(); // should be cached
    expect(computeCount).toBe(1);

    count.set(0); // same value, no change
    doubled.get();
    expect(computeCount).toBe(1);
  });

  it('chain of derived atoms', () => {
    const base = atom(2);
    const doubled = derived((get) => get(base) * 2);
    const quadrupled = derived((get) => get(doubled) * 2);

    expect(quadrupled.get()).toBe(8);

    base.set(3);
    expect(quadrupled.get()).toBe(12);
  });

  it('diamond dependency (glitch-free)', () => {
    const source = atom(1);
    const left = derived((get) => get(source) + 1);
    const right = derived((get) => get(source) + 2);
    const combined = derived((get) => get(left) + get(right));

    expect(combined.get()).toBe(5); // (1+1) + (1+2)

    source.set(10);
    expect(combined.get()).toBe(23); // (10+1) + (10+2)
  });

  it('supports dynamic dependencies', () => {
    const toggle = atom(true);
    const a = atom('A');
    const b = atom('B');

    const value = derived((get) => {
      if (get(toggle)) {
        return get(a);
      }
      return get(b);
    });

    expect(value.get()).toBe('A');

    toggle.set(false);
    expect(value.get()).toBe('B');

    // Changing 'a' should not trigger recomputation when toggle is false
    const listener = vi.fn();
    value.subscribe(listener);

    a.set('A2');
    // Should not be called since derived no longer depends on 'a'
    expect(listener).not.toHaveBeenCalled();

    b.set('B2');
    expect(listener).toHaveBeenCalledWith('B2');
  });

  it('unsubscribes correctly', () => {
    const count = atom(0);
    const doubled = derived((get) => get(count) * 2);
    const listener = vi.fn();
    const unsub = doubled.subscribe(listener);

    count.set(1);
    expect(listener).toHaveBeenCalledTimes(1);

    unsub();
    count.set(2);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('derived from another derived atom', () => {
    const count = atom(5);
    const doubled = derived((get) => get(count) * 2);
    const message = derived((get) => `value: ${String(get(doubled))}`);

    expect(message.get()).toBe('value: 10');

    count.set(3);
    expect(message.get()).toBe('value: 6');
  });

  it('handles boolean derived values', () => {
    const count = atom(0);
    const isPositive = derived((get) => get(count) > 0);

    expect(isPositive.get()).toBe(false);
    count.set(5);
    expect(isPositive.get()).toBe(true);
    count.set(-1);
    expect(isPositive.get()).toBe(false);
  });

  it('handles array derived values', () => {
    const items = atom([1, 2, 3, 4, 5]);
    const evens = derived((get) => get(items).filter((n) => n % 2 === 0));

    expect(evens.get()).toEqual([2, 4]);

    items.set([10, 11, 12]);
    expect(evens.get()).toEqual([10, 12]);
  });
});
