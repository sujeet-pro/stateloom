import { describe, it, expect, vi } from 'vitest';
import { signal } from '../src/index.js';

describe('signal', () => {
  it('returns initial value', () => {
    const s = signal(42);
    expect(s.get()).toBe(42);
  });

  it('returns updated value after set', () => {
    const s = signal(0);
    s.set(5);
    expect(s.get()).toBe(5);
  });

  it('updates via function', () => {
    const s = signal(10);
    s.update((n) => n + 5);
    expect(s.get()).toBe(15);
  });

  it('notifies subscribers on set', () => {
    const s = signal(0);
    const listener = vi.fn();
    s.subscribe(listener);

    s.set(1);
    expect(listener).toHaveBeenCalledWith(1);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('does not notify when value is equal (Object.is)', () => {
    const s = signal(0);
    const listener = vi.fn();
    s.subscribe(listener);

    s.set(0);
    expect(listener).not.toHaveBeenCalled();
  });

  it('does not notify for NaN === NaN', () => {
    const s = signal(NaN);
    const listener = vi.fn();
    s.subscribe(listener);

    s.set(NaN);
    expect(listener).not.toHaveBeenCalled();
  });

  it('distinguishes +0 and -0', () => {
    const s = signal(0);
    const listener = vi.fn();
    s.subscribe(listener);

    s.set(-0);
    // Object.is(0, -0) is false
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('supports custom equality function', () => {
    const s = signal(
      { name: 'Alice', age: 30 },
      { equals: (a, b) => a.name === b.name && a.age === b.age },
    );
    const listener = vi.fn();
    s.subscribe(listener);

    // Same logical value, different reference
    s.set({ name: 'Alice', age: 30 });
    expect(listener).not.toHaveBeenCalled();

    // Different value
    s.set({ name: 'Bob', age: 25 });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('unsubscribes correctly', () => {
    const s = signal(0);
    const listener = vi.fn();
    const unsub = s.subscribe(listener);

    s.set(1);
    expect(listener).toHaveBeenCalledTimes(1);

    unsub();
    s.set(2);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('supports multiple subscribers', () => {
    const s = signal(0);
    const a = vi.fn();
    const b = vi.fn();
    s.subscribe(a);
    s.subscribe(b);

    s.set(1);
    expect(a).toHaveBeenCalledWith(1);
    expect(b).toHaveBeenCalledWith(1);
  });

  it('handles update that produces same value (no-op)', () => {
    const s = signal(5);
    const listener = vi.fn();
    s.subscribe(listener);

    s.update((n) => n);
    expect(listener).not.toHaveBeenCalled();
  });

  it('works with various types', () => {
    const str = signal('hello');
    expect(str.get()).toBe('hello');
    str.set('world');
    expect(str.get()).toBe('world');

    const bool = signal(true);
    expect(bool.get()).toBe(true);

    const arr = signal([1, 2, 3]);
    expect(arr.get()).toEqual([1, 2, 3]);

    const nul = signal<string | null>(null);
    expect(nul.get()).toBeNull();

    const undef = signal<number | undefined>(undefined);
    expect(undef.get()).toBeUndefined();
  });
});
