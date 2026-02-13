import { describe, it, expectTypeOf } from 'vitest';
import { observable, snapshot, ref } from '../src/index.js';
import type { Ref, Snapshot } from '../src/index.js';

describe('type inference', () => {
  it('observable preserves the input type', () => {
    const state = observable({ count: 0, name: 'Alice' });
    expectTypeOf(state.count).toEqualTypeOf<number>();
    expectTypeOf(state.name).toEqualTypeOf<string>();
  });

  it('observable preserves nested object types', () => {
    const state = observable({
      user: { name: 'Alice', age: 30 },
    });
    expectTypeOf(state.user).toEqualTypeOf<{ name: string; age: number }>();
    expectTypeOf(state.user.name).toEqualTypeOf<string>();
  });

  it('observable preserves array types', () => {
    const state = observable({ items: [1, 2, 3] });
    expectTypeOf(state.items).toEqualTypeOf<number[]>();
  });

  it('snapshot returns Snapshot<T> (deeply readonly)', () => {
    const state = observable({ a: 1, b: { c: 2 } });
    const snap = snapshot(state);
    expectTypeOf(snap).toEqualTypeOf<Snapshot<{ a: number; b: { c: number } }>>();
  });

  it('ref wraps value in Ref<T>', () => {
    const r = ref(42);
    expectTypeOf(r).toEqualTypeOf<Ref<number>>();
    expectTypeOf(r.current).toEqualTypeOf<number>();
  });

  it('ref works with complex types', () => {
    const r = ref({ x: 1, y: 'hello' });
    expectTypeOf(r.current).toEqualTypeOf<{ x: number; y: string }>();
  });

  it('snapshot Ref values preserve Ref<T> type', () => {
    const state = observable({ data: ref({ count: 0 }) });
    const snap = snapshot(state);
    expectTypeOf(snap.data).toEqualTypeOf<Snapshot<Ref<{ count: number }>>>();
  });
});
