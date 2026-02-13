import { describe, it, expectTypeOf } from 'vitest';
import type { Subscribable } from '@stateloom/core';

import { mockSubscribable, mockStore, collectValues } from '../src/index.js';
import type { CollectedValues } from '../src/index.js';

describe('type compatibility', () => {
  describe('MockSubscribable satisfies Subscribable', () => {
    it('is assignable to Subscribable<T>', () => {
      const mock = mockSubscribable(0);
      expectTypeOf(mock).toExtend<Subscribable<number>>();
    });

    it('get() returns the correct type', () => {
      const mock = mockSubscribable('hello');
      expectTypeOf(mock.get()).toEqualTypeOf<string>();
    });

    it('subscribe() returns an unsubscribe function', () => {
      const mock = mockSubscribable(0);
      expectTypeOf(
        mock.subscribe(() => {
          /* noop */
        }),
      ).toEqualTypeOf<() => void>();
    });

    it('can be passed to functions expecting Subscribable', () => {
      function consume<T>(source: Subscribable<T>): T {
        return source.get();
      }

      const mock = mockSubscribable(42);
      expectTypeOf(consume(mock)).toEqualTypeOf<number>();
    });
  });

  describe('MockStoreApi structural compatibility', () => {
    it('has get() returning T', () => {
      const store = mockStore({ count: 0 });
      expectTypeOf(store.get()).toEqualTypeOf<{ count: number }>();
    });

    it('has getState() returning T', () => {
      const store = mockStore({ count: 0 });
      expectTypeOf(store.getState()).toEqualTypeOf<{ count: number }>();
    });

    it('has setState accepting partial or updater', () => {
      const store = mockStore({ count: 0, name: '' });
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expectTypeOf(store.setState).toBeCallableWith({ count: 1 });
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expectTypeOf(store.setState).toBeCallableWith((s: { count: number; name: string }) => ({
        count: s.count + 1,
      }));
    });

    it('has subscribe with store-style listener', () => {
      const store = mockStore({ count: 0 });
      type ExpectedListener = (state: { count: number }, prevState: { count: number }) => void;
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expectTypeOf(store.subscribe).parameter(0).toExtend<ExpectedListener>();
    });

    it('is assignable to Subscribable<T>', () => {
      const store = mockStore({ count: 0 });
      expectTypeOf(store).toExtend<Subscribable<{ count: number }>>();
    });

    it('getInitialState returns frozen T', () => {
      const store = mockStore({ count: 0 });
      expectTypeOf(store.getInitialState()).toEqualTypeOf<{ count: number }>();
    });

    it('getStateHistory returns readonly array', () => {
      const store = mockStore({ count: 0 });
      expectTypeOf(store.getStateHistory()).toEqualTypeOf<readonly { count: number }[]>();
    });
  });

  describe('CollectedValues', () => {
    it('is an array of T', () => {
      const mock = mockSubscribable(0);
      const values = collectValues(mock);
      expectTypeOf(values).toExtend<number[]>();
      values.unsubscribe();
    });

    it('has an unsubscribe method', () => {
      const mock = mockSubscribable(0);
      const values = collectValues(mock);
      expectTypeOf(values.unsubscribe).toEqualTypeOf<() => void>();
      values.unsubscribe();
    });

    it('matches CollectedValues interface', () => {
      const mock = mockSubscribable('a');
      const values = collectValues(mock);
      expectTypeOf(values).toExtend<CollectedValues<string>>();
      values.unsubscribe();
    });
  });
});
