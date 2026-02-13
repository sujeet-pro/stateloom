import { signal } from '@stateloom/core';
import { toWritable } from '../src/to-writable.js';
import { describe, it, expect, expectTypeOf } from 'vitest';
import type { Writable } from 'svelte/store';

describe('toWritable', () => {
  it('calls subscriber immediately with the current value', () => {
    const count = signal(42);
    const writable = toWritable(count);

    const values: number[] = [];
    writable.subscribe((v) => values.push(v));

    expect(values).toEqual([42]);
  });

  it('notifies subscriber on value changes via set', () => {
    const count = signal(0);
    const writable = toWritable(count);

    const values: number[] = [];
    writable.subscribe((v) => values.push(v));

    writable.set(5);
    writable.set(10);

    expect(values).toEqual([0, 5, 10]);
  });

  it('notifies subscriber on value changes via update', () => {
    const count = signal(1);
    const writable = toWritable(count);

    const values: number[] = [];
    writable.subscribe((v) => values.push(v));

    writable.update((n) => n + 1);
    writable.update((n) => n * 3);

    expect(values).toEqual([1, 2, 6]);
  });

  it('set delegates to the underlying signal', () => {
    const count = signal(0);
    const writable = toWritable(count);

    writable.set(99);

    expect(count.get()).toBe(99);
  });

  it('update delegates to the underlying signal', () => {
    const count = signal(10);
    const writable = toWritable(count);

    writable.update((n) => n + 5);

    expect(count.get()).toBe(15);
  });

  it('propagates changes from underlying signal to writable subscribers', () => {
    const count = signal(0);
    const writable = toWritable(count);

    const values: number[] = [];
    writable.subscribe((v) => values.push(v));

    // Change via the original signal, not the writable
    count.set(77);

    expect(values).toEqual([0, 77]);
  });

  it('bidirectional sync — writable.set reflects in signal.get', () => {
    const count = signal(0);
    const writable = toWritable(count);

    writable.set(50);
    expect(count.get()).toBe(50);

    count.set(100);
    // Verify the writable subscriber sees it
    const values: number[] = [];
    writable.subscribe((v) => values.push(v));
    expect(values).toEqual([100]);
  });

  it('stops notifications after unsubscribe', () => {
    const count = signal(0);
    const writable = toWritable(count);

    const values: number[] = [];
    const unsub = writable.subscribe((v) => values.push(v));

    writable.set(1);
    unsub();
    writable.set(2);

    expect(values).toEqual([0, 1]);
  });

  it('respects signal equality semantics (no-op set)', () => {
    const count = signal(5);
    const writable = toWritable(count);

    const values: number[] = [];
    writable.subscribe((v) => values.push(v));

    writable.set(5); // same value, should be no-op

    expect(values).toEqual([5]);
  });

  it('works with destructured methods (this: void)', () => {
    const count = signal(0);
    const writable = toWritable(count);
    const { subscribe, set, update } = writable;

    const values: number[] = [];
    subscribe((v) => values.push(v));

    set(10);
    update((n) => n + 1);

    expect(values).toEqual([0, 10, 11]);
    expect(count.get()).toBe(11);
  });

  it('supports multiple independent subscribers', () => {
    const count = signal(0);
    const writable = toWritable(count);

    const valuesA: number[] = [];
    const valuesB: number[] = [];
    const unsubA = writable.subscribe((v) => valuesA.push(v));
    writable.set(1);
    const unsubB = writable.subscribe((v) => valuesB.push(v));
    writable.set(2);

    unsubA();
    writable.set(3);

    expect(valuesA).toEqual([0, 1, 2]);
    expect(valuesB).toEqual([1, 2, 3]);

    unsubB();
  });

  it('returns correct Writable type', () => {
    const count = signal(0);
    const writable = toWritable(count);

    expectTypeOf(writable).toExtend<Writable<number>>();
    expectTypeOf(writable.subscribe).toBeFunction();
    expectTypeOf(writable.set).toBeFunction();
    expectTypeOf(writable.update).toBeFunction();
  });
});
