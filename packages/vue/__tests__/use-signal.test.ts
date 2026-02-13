/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { describe, it, expect } from 'vitest';
import { effectScope, watch } from 'vue';
import { signal, computed, batch } from '@stateloom/core';
import { useSignal } from '../src/index.js';

describe('useSignal', () => {
  it('returns initial value as a ref', () => {
    const scope = effectScope();
    const s = signal(42);

    scope.run(() => {
      const ref = useSignal(s);
      expect(ref.value).toBe(42);
    });

    scope.stop();
  });

  it('updates ref when signal changes', () => {
    const scope = effectScope();
    const s = signal(0);

    const ref = scope.run(() => useSignal(s))!;

    s.set(99);
    expect(ref.value).toBe(99);

    scope.stop();
  });

  it('tracks multiple signal changes', () => {
    const scope = effectScope();
    const s = signal('hello');

    const ref = scope.run(() => useSignal(s))!;

    s.set('world');
    expect(ref.value).toBe('world');

    s.set('foo');
    expect(ref.value).toBe('foo');

    scope.stop();
  });

  it('works with computed signals', () => {
    const scope = effectScope();
    const count = signal(3);
    const doubled = computed(() => count.get() * 2);

    const ref = scope.run(() => useSignal(doubled))!;
    expect(ref.value).toBe(6);

    count.set(10);
    expect(ref.value).toBe(20);

    scope.stop();
  });

  it('unsubscribes on scope dispose', () => {
    const scope = effectScope();
    const s = signal(0);

    const ref = scope.run(() => useSignal(s))!;
    expect(ref.value).toBe(0);

    scope.stop();

    // After scope is stopped, ref should not update
    s.set(100);
    expect(ref.value).toBe(0);
  });

  it('handles object values with shallowRef semantics', () => {
    const scope = effectScope();
    const s = signal({ count: 0 });

    const ref = scope.run(() => useSignal(s))!;
    expect(ref.value).toEqual({ count: 0 });

    s.set({ count: 5 });
    expect(ref.value).toEqual({ count: 5 });

    scope.stop();
  });

  it('handles batched updates', () => {
    const scope = effectScope();
    const a = signal(1);
    const b = signal(2);
    const sum = computed(() => a.get() + b.get());

    const ref = scope.run(() => useSignal(sum))!;
    expect(ref.value).toBe(3);

    batch(() => {
      a.set(10);
      b.set(20);
    });

    expect(ref.value).toBe(30);

    scope.stop();
  });

  it('triggers Vue watchers when value changes', async () => {
    const scope = effectScope();
    const s = signal(0);
    const values: number[] = [];

    scope.run(() => {
      const ref = useSignal(s);
      watch(
        () => ref.value,
        (val) => {
          values.push(val);
        },
      );
    });

    s.set(1);
    // Vue watchers are async — flush via microtask
    await Promise.resolve();
    expect(values).toContain(1);

    scope.stop();
  });

  it('handles undefined and null values', () => {
    const scope = effectScope();
    const s = signal<string | undefined>(undefined);

    const ref = scope.run(() => useSignal(s))!;
    expect(ref.value).toBeUndefined();

    s.set('hello');
    expect(ref.value).toBe('hello');

    s.set(undefined);
    expect(ref.value).toBeUndefined();

    scope.stop();
  });

  it('works with signals holding arrays', () => {
    const scope = effectScope();
    const s = signal<readonly number[]>([1, 2, 3]);

    const ref = scope.run(() => useSignal(s))!;
    expect(ref.value).toEqual([1, 2, 3]);

    s.set([4, 5]);
    expect(ref.value).toEqual([4, 5]);

    scope.stop();
  });

  it('supports multiple refs from the same signal', () => {
    const scope = effectScope();
    const s = signal(0);

    const [ref1, ref2] = scope.run(() => [useSignal(s), useSignal(s)])!;

    s.set(42);
    expect(ref1.value).toBe(42);
    expect(ref2.value).toBe(42);

    scope.stop();
  });
});
