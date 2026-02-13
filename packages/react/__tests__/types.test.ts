import { describe, it, expectTypeOf } from 'vitest';
import { signal, computed } from '@stateloom/core';
import type { Subscribable } from '@stateloom/core';
import { useSignal } from '../src/index.js';
import { useStore } from '../src/store.js';
import { useAtom, useAtomValue, useSetAtom } from '../src/atom.js';
import { useSnapshot } from '../src/proxy.js';
import type { StoreApi } from '@stateloom/store';
import type { Atom, AnyReadableAtom } from '@stateloom/atom';
import type { Snapshot } from '@stateloom/proxy';

// Type tests use `() => hook(...)` with `expectTypeOf(fn).returns` to verify
// return type inference WITHOUT executing hooks outside a React render context.

describe('type inference', () => {
  describe('useSignal', () => {
    it('infers number from number signal', () => {
      const s = signal(0);
      const fn = () => useSignal(s);
      expectTypeOf(fn).returns.toEqualTypeOf<number>();
    });

    it('infers string from string signal', () => {
      const s = signal('hello');
      const fn = () => useSignal(s);
      expectTypeOf(fn).returns.toEqualTypeOf<string>();
    });

    it('infers object type from object signal', () => {
      const s = signal({ name: 'Alice', age: 30 });
      const fn = () => useSignal(s);
      expectTypeOf(fn).returns.toEqualTypeOf<{ name: string; age: number }>();
    });

    it('infers type from computed signal', () => {
      const s = signal(5);
      const c = computed(() => s.get() * 2);
      const fn = () => useSignal(c);
      expectTypeOf(fn).returns.toEqualTypeOf<number>();
    });

    it('accepts any Subscribable', () => {
      const sub: Subscribable<boolean> = {
        get: () => true,
        // eslint-disable-next-line @typescript-eslint/no-empty-function
        subscribe: () => () => {},
      };
      const fn = () => useSignal(sub);
      expectTypeOf(fn).returns.toEqualTypeOf<boolean>();
    });

    it('infers union types', () => {
      const s = signal<string | null>(null);
      const fn = () => useSignal(s);
      expectTypeOf(fn).returns.toEqualTypeOf<string | null>();
    });
  });

  describe('useStore', () => {
    it('returns full state type without selector', () => {
      type State = { count: number; name: string };
      const store = {} as StoreApi<State>;
      const fn = () => useStore(store);
      expectTypeOf(fn).returns.toEqualTypeOf<State>();
    });

    it('infers selector return type', () => {
      type State = { count: number; name: string };
      const store = {} as StoreApi<State>;
      const fn = () => useStore(store, (s) => s.count);
      expectTypeOf(fn).returns.toEqualTypeOf<number>();
    });

    it('infers derived selector type', () => {
      type State = { count: number; name: string };
      const store = {} as StoreApi<State>;
      const fn = () => useStore(store, (s) => ({ doubled: s.count * 2 }));
      expectTypeOf(fn).returns.toEqualTypeOf<{ doubled: number }>();
    });
  });

  describe('useAtom', () => {
    it('returns [value, setter] tuple', () => {
      const a = {} as Atom<number>;
      const fn = () => useAtom(a);
      expectTypeOf(fn).returns.toEqualTypeOf<[number, (value: number) => void]>();
    });

    it('infers string atom type', () => {
      const a = {} as Atom<string>;
      const fn = () => useAtom(a);
      expectTypeOf(fn).returns.toEqualTypeOf<[string, (value: string) => void]>();
    });
  });

  describe('useAtomValue', () => {
    it('returns value type for base atom', () => {
      const a = {} as Atom<number>;
      const fn = () => useAtomValue(a);
      expectTypeOf(fn).returns.toEqualTypeOf<number>();
    });

    it('returns value type for any readable atom', () => {
      const a = {} as AnyReadableAtom<string>;
      const fn = () => useAtomValue(a);
      expectTypeOf(fn).returns.toEqualTypeOf<string>();
    });
  });

  describe('useSetAtom', () => {
    it('returns setter function', () => {
      const a = {} as Atom<number>;
      const fn = () => useSetAtom(a);
      expectTypeOf(fn).returns.toEqualTypeOf<(value: number) => void>();
    });
  });

  describe('useSnapshot', () => {
    it('returns Snapshot type', () => {
      type State = { count: number; nested: { value: string } };
      const proxy = {} as State;
      const fn = () => useSnapshot(proxy);
      expectTypeOf(fn).returns.toEqualTypeOf<Snapshot<State>>();
    });
  });
});
