import { describe, it, expectTypeOf } from 'vitest';
import { effectScope, type Ref } from 'vue';
import { signal, computed } from '@stateloom/core';
import type { Subscribable } from '@stateloom/core';
import { createStore } from '@stateloom/store';
import { useSignal, useStore } from '../src/index.js';

type CounterWithNameState = {
  count: number;
  name: string;
  increment: () => void;
};

type ItemsState = {
  items: number[];
};

describe('type inference', () => {
  describe('useSignal', () => {
    it('infers number type from signal', () => {
      const scope = effectScope();
      scope.run(() => {
        const s = signal(42);
        const ref = useSignal(s);
        expectTypeOf(ref).toEqualTypeOf<Readonly<Ref<number>>>();
        expectTypeOf(ref.value).toEqualTypeOf<number>();
      });
      scope.stop();
    });

    it('infers string type from signal', () => {
      const scope = effectScope();
      scope.run(() => {
        const s = signal('hello');
        const ref = useSignal(s);
        expectTypeOf(ref.value).toEqualTypeOf<string>();
      });
      scope.stop();
    });

    it('infers object type from signal', () => {
      const scope = effectScope();
      scope.run(() => {
        const s = signal({ count: 0, name: 'test' });
        const ref = useSignal(s);
        expectTypeOf(ref.value).toEqualTypeOf<{
          count: number;
          name: string;
        }>();
      });
      scope.stop();
    });

    it('infers type from computed signal', () => {
      const scope = effectScope();
      scope.run(() => {
        const s = signal(5);
        const c = computed(() => s.get() * 2);
        const ref = useSignal(c);
        expectTypeOf(ref.value).toEqualTypeOf<number>();
      });
      scope.stop();
    });

    it('accepts any Subscribable<T>', () => {
      const scope = effectScope();
      scope.run(() => {
        const subscribable: Subscribable<boolean> = {
          get: () => true,
          subscribe: () => () => {
            /* noop */
          },
        };
        const ref = useSignal(subscribable);
        expectTypeOf(ref.value).toEqualTypeOf<boolean>();
      });
      scope.stop();
    });
  });

  describe('useStore', () => {
    it('infers full state type without selector', () => {
      const scope = effectScope();
      scope.run(() => {
        const store = createStore<CounterWithNameState>((set) => ({
          count: 0,
          name: 'test',
          increment: () => {
            set((s) => ({ count: s.count + 1 }));
          },
        }));
        const ref = useStore(store);
        expectTypeOf(ref.value.count).toEqualTypeOf<number>();
        expectTypeOf(ref.value.name).toEqualTypeOf<string>();
        store.destroy();
      });
      scope.stop();
    });

    it('infers selected type with selector', () => {
      const scope = effectScope();
      scope.run(() => {
        const store = createStore<CounterWithNameState>((set) => ({
          count: 0,
          name: 'test',
          increment: () => {
            set((s) => ({ count: s.count + 1 }));
          },
        }));
        const ref = useStore(store, (s) => s.count);
        expectTypeOf(ref).toEqualTypeOf<Readonly<Ref<number>>>();
        expectTypeOf(ref.value).toEqualTypeOf<number>();
        store.destroy();
      });
      scope.stop();
    });

    it('infers derived type from selector', () => {
      const scope = effectScope();
      scope.run(() => {
        const store = createStore<ItemsState>(() => ({
          items: [1, 2, 3],
        }));
        const ref = useStore(store, (s) => s.items.length);
        expectTypeOf(ref.value).toEqualTypeOf<number>();
        store.destroy();
      });
      scope.stop();
    });

    it('accepts Subscribable<T> with selector', () => {
      const scope = effectScope();
      scope.run(() => {
        const s = signal({ x: 1, y: 2 });
        const ref = useStore(s, (v) => v.x);
        expectTypeOf(ref.value).toEqualTypeOf<number>();
      });
      scope.stop();
    });
  });
});
