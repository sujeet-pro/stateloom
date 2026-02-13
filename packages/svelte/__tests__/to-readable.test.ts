import { signal, computed } from '@stateloom/core';
import type { Subscribable } from '@stateloom/core';
import { toReadable } from '../src/to-readable.js';
import { describe, it, expect, expectTypeOf } from 'vitest';

describe('toReadable', () => {
  it('calls subscriber immediately with the current value', () => {
    const count = signal(42);
    const readable = toReadable(count);

    const values: number[] = [];
    readable.subscribe((v) => values.push(v));

    expect(values).toEqual([42]);
  });

  it('notifies subscriber on value changes', () => {
    const count = signal(0);
    const readable = toReadable(count);

    const values: number[] = [];
    readable.subscribe((v) => values.push(v));

    count.set(1);
    count.set(2);

    expect(values).toEqual([0, 1, 2]);
  });

  it('stops notifications after unsubscribe', () => {
    const count = signal(0);
    const readable = toReadable(count);

    const values: number[] = [];
    const unsub = readable.subscribe((v) => values.push(v));

    count.set(1);
    unsub();
    count.set(2);

    expect(values).toEqual([0, 1]);
  });

  it('supports multiple independent subscribers', () => {
    const count = signal(10);
    const readable = toReadable(count);

    const valuesA: number[] = [];
    const valuesB: number[] = [];
    const unsubA = readable.subscribe((v) => valuesA.push(v));
    const unsubB = readable.subscribe((v) => valuesB.push(v));

    count.set(20);
    unsubA();
    count.set(30);

    expect(valuesA).toEqual([10, 20]);
    expect(valuesB).toEqual([10, 20, 30]);

    unsubB();
  });

  it('works with computed signals', () => {
    const count = signal(3);
    const doubled = computed(() => count.get() * 2);
    const readable = toReadable(doubled);

    const values: number[] = [];
    readable.subscribe((v) => values.push(v));

    // Immediate call with computed's current value
    expect(values).toEqual([6]);

    // Computed is lazy — subscriber fires when the computed refreshes
    count.set(5);
    doubled.get(); // triggers recomputation → subscriber notification
    expect(values).toEqual([6, 10]);
  });

  it('handles null and undefined values', () => {
    const nullable = signal<string | null>(null);
    const readable = toReadable(nullable);

    const values: (string | null)[] = [];
    readable.subscribe((v) => values.push(v));

    nullable.set('hello');
    nullable.set(null);

    expect(values).toEqual([null, 'hello', null]);
  });

  it('handles undefined initial value', () => {
    const undef = signal<number | undefined>(undefined);
    const readable = toReadable(undef);

    const values: (number | undefined)[] = [];
    readable.subscribe((v) => values.push(v));

    undef.set(5);

    expect(values).toEqual([undefined, 5]);
  });

  it('works with destructured subscribe (this: void)', () => {
    const count = signal(7);
    const readable = toReadable(count);
    const { subscribe } = readable;

    const values: number[] = [];
    subscribe((v) => values.push(v));

    count.set(8);

    expect(values).toEqual([7, 8]);
  });

  it('works with any Subscribable, not just signals', () => {
    const values: number[] = [];
    let callback: ((v: number) => void) | undefined;

    const custom: Subscribable<number> = {
      get: () => 99,
      subscribe: (cb) => {
        callback = cb;
        return () => {
          callback = undefined;
        };
      },
    };

    const readable = toReadable(custom);
    readable.subscribe((v) => values.push(v));

    expect(values).toEqual([99]);

    callback?.(100);
    expect(values).toEqual([99, 100]);
  });

  it('returns correct type', () => {
    const count = signal(0);
    const readable = toReadable(count);

    expectTypeOf(readable.subscribe).toBeFunction();
    expectTypeOf(readable).toHaveProperty('subscribe');
  });
});
