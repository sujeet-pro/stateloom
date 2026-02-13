import { describe, it, expectTypeOf } from 'vitest';
import { signal, computed, effect } from '../src/index.js';
import type { Signal, ReadonlySignal, Subscribable } from '../src/index.js';

describe('type inference', () => {
  it('infers signal type from initial value', () => {
    const s = signal(42);
    expectTypeOf(s.get()).toEqualTypeOf<number>();
    expectTypeOf(s).toExtend<Signal<number>>();
  });

  it('infers signal type for objects', () => {
    const s = signal({ name: 'Alice', age: 30 });
    expectTypeOf(s.get()).toEqualTypeOf<{ name: string; age: number }>();
  });

  it('infers computed type from return value', () => {
    const s = signal('hello');
    const c = computed(() => s.get().length);
    expectTypeOf(c.get()).toEqualTypeOf<number>();
    expectTypeOf(c).toExtend<ReadonlySignal<number>>();
  });

  it('signal satisfies Subscribable', () => {
    const s = signal(0);
    expectTypeOf(s).toExtend<Subscribable<number>>();
  });

  it('computed satisfies Subscribable', () => {
    const c = computed(() => 42);
    expectTypeOf(c).toExtend<Subscribable<number>>();
  });

  it('effect returns a dispose function', () => {
    const dispose = effect(() => undefined);
    expectTypeOf(dispose).toEqualTypeOf<() => void>();
  });

  it('subscribe callback receives the value type', () => {
    const s = signal('test');
    s.subscribe((value) => {
      expectTypeOf(value).toEqualTypeOf<string>();
    });
  });

  it('signal.update receives the current type', () => {
    const s = signal(42);
    s.update((current) => {
      expectTypeOf(current).toEqualTypeOf<number>();
      return current + 1;
    });
  });

  it('signal with explicit generic', () => {
    const s = signal<string | null>(null);
    expectTypeOf(s.get()).toEqualTypeOf<string | null>();
  });

  it('computed with explicit generic', () => {
    const c = computed<number>(() => 42);
    expectTypeOf(c.get()).toEqualTypeOf<number>();
  });
});
