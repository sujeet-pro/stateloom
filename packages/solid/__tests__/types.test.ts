import { describe, it, expectTypeOf } from 'vitest';
import { createRoot } from 'solid-js';
import type { Accessor } from 'solid-js';
import { signal, computed } from '@stateloom/core';
import type { Subscribable, Scope } from '@stateloom/core';
import { useSignal, useStore, useScope } from '../src/index.js';
import type { ScopeProviderProps } from '../src/index.js';

describe('type inference', () => {
  describe('useSignal', () => {
    it('infers number type from signal', () => {
      createRoot((dispose) => {
        const s = signal(42);
        const value = useSignal(s);
        expectTypeOf(value).toEqualTypeOf<Accessor<number>>();
        expectTypeOf(value()).toEqualTypeOf<number>();
        dispose();
      });
    });

    it('infers string type from signal', () => {
      createRoot((dispose) => {
        const s = signal('hello');
        const value = useSignal(s);
        expectTypeOf(value()).toEqualTypeOf<string>();
        dispose();
      });
    });

    it('infers object type from signal', () => {
      createRoot((dispose) => {
        const s = signal({ count: 0, name: 'test' });
        const value = useSignal(s);
        expectTypeOf(value()).toEqualTypeOf<{ count: number; name: string }>();
        dispose();
      });
    });

    it('infers type from computed signal', () => {
      createRoot((dispose) => {
        const s = signal(5);
        const c = computed(() => s.get() * 2);
        const value = useSignal(c);
        expectTypeOf(value()).toEqualTypeOf<number>();
        dispose();
      });
    });

    it('accepts any Subscribable<T>', () => {
      createRoot((dispose) => {
        const subscribable: Subscribable<boolean> = {
          get: () => true,
          subscribe: () => () => {
            /* noop */
          },
        };
        const value = useSignal(subscribable);
        expectTypeOf(value()).toEqualTypeOf<boolean>();
        dispose();
      });
    });
  });

  describe('useStore', () => {
    it('infers full state type without selector', () => {
      createRoot((dispose) => {
        const s = signal({ count: 0, name: 'test' });
        const state = useStore(s);
        expectTypeOf(state()).toEqualTypeOf<{ count: number; name: string }>();
        dispose();
      });
    });

    it('infers selected type with selector', () => {
      createRoot((dispose) => {
        const s = signal({ count: 0, name: 'test' });
        const count = useStore(s, (state) => state.count);
        expectTypeOf(count).toEqualTypeOf<Accessor<number>>();
        expectTypeOf(count()).toEqualTypeOf<number>();
        dispose();
      });
    });

    it('infers derived type from selector', () => {
      createRoot((dispose) => {
        const s = signal({ items: [1, 2, 3] });
        const length = useStore(s, (state) => state.items.length);
        expectTypeOf(length()).toEqualTypeOf<number>();
        dispose();
      });
    });

    it('accepts Subscribable<T> with selector', () => {
      createRoot((dispose) => {
        const s = signal({ x: 1, y: 2 });
        const x = useStore(s, (v) => v.x);
        expectTypeOf(x()).toEqualTypeOf<number>();
        dispose();
      });
    });
  });

  describe('useScope', () => {
    it('returns Scope | undefined', () => {
      createRoot((dispose) => {
        const scope = useScope();
        expectTypeOf(scope).toEqualTypeOf<Scope | undefined>();
        dispose();
      });
    });
  });

  describe('ScopeProviderProps', () => {
    it('has required scope property', () => {
      expectTypeOf<ScopeProviderProps>().toHaveProperty('scope');
      expectTypeOf<ScopeProviderProps['scope']>().toEqualTypeOf<Scope>();
    });

    it('has required children property', () => {
      expectTypeOf<ScopeProviderProps>().toHaveProperty('children');
    });
  });
});
