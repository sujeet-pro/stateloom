import { describe, it, expect, vi } from 'vitest';
import { atom } from '../src/index.js';
import { lookupConfig } from '../src/internals.js';

describe('atom', () => {
  it('returns initial value', () => {
    const count = atom(0);
    expect(count.get()).toBe(0);
  });

  it('returns updated value after set', () => {
    const count = atom(0);
    count.set(5);
    expect(count.get()).toBe(5);
  });

  it('updates via function', () => {
    const count = atom(10);
    count.update((n) => n + 5);
    expect(count.get()).toBe(15);
  });

  it('notifies subscribers on set', () => {
    const count = atom(0);
    const listener = vi.fn();
    count.subscribe(listener);

    count.set(1);
    expect(listener).toHaveBeenCalledWith(1);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('does not notify when value is equal (Object.is)', () => {
    const count = atom(0);
    const listener = vi.fn();
    count.subscribe(listener);

    count.set(0);
    expect(listener).not.toHaveBeenCalled();
  });

  it('does not notify for NaN === NaN', () => {
    const count = atom(NaN);
    const listener = vi.fn();
    count.subscribe(listener);

    count.set(NaN);
    expect(listener).not.toHaveBeenCalled();
  });

  it('unsubscribes correctly', () => {
    const count = atom(0);
    const listener = vi.fn();
    const unsub = count.subscribe(listener);

    count.set(1);
    expect(listener).toHaveBeenCalledTimes(1);

    unsub();
    count.set(2);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('supports multiple subscribers', () => {
    const count = atom(0);
    const a = vi.fn();
    const b = vi.fn();
    count.subscribe(a);
    count.subscribe(b);

    count.set(1);
    expect(a).toHaveBeenCalledWith(1);
    expect(b).toHaveBeenCalledWith(1);
  });

  it('handles update that produces same value (no-op)', () => {
    const count = atom(5);
    const listener = vi.fn();
    count.subscribe(listener);

    count.update((n) => n);
    expect(listener).not.toHaveBeenCalled();
  });

  it('works with various types', () => {
    const str = atom('hello');
    expect(str.get()).toBe('hello');
    str.set('world');
    expect(str.get()).toBe('world');

    const bool = atom(true);
    expect(bool.get()).toBe(true);

    const arr = atom([1, 2, 3]);
    expect(arr.get()).toEqual([1, 2, 3]);

    const nul = atom<string | null>(null);
    expect(nul.get()).toBeNull();

    const undef = atom<number | undefined>(undefined);
    expect(undef.get()).toBeUndefined();
  });

  it('works with object values', () => {
    const user = atom({ name: 'Alice', age: 30 });
    expect(user.get()).toEqual({ name: 'Alice', age: 30 });

    user.set({ name: 'Bob', age: 25 });
    expect(user.get()).toEqual({ name: 'Bob', age: 25 });
  });

  it('each atom instance is independent', () => {
    const a = atom(1);
    const b = atom(2);

    expect(a.get()).toBe(1);
    expect(b.get()).toBe(2);

    a.set(10);
    expect(a.get()).toBe(10);
    expect(b.get()).toBe(2);
  });

  it('subscriber receives new value on each change', () => {
    const count = atom(0);
    const values: number[] = [];
    count.subscribe((v) => values.push(v));

    count.set(1);
    count.set(2);
    count.set(3);

    expect(values).toEqual([1, 2, 3]);
  });

  it('distinguishes +0 and -0', () => {
    const s = atom(0);
    const listener = vi.fn();
    s.subscribe(listener);

    s.set(-0);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('lookupConfig throws for non-registered objects', () => {
    expect(() => lookupConfig({})).toThrow('Invalid atom: object is not a registered atom');
  });
});
