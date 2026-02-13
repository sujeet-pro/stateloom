/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { describe, it, expect } from 'vitest';
import { effectScope } from 'vue';
import { signal } from '@stateloom/core';
import { createStore } from '@stateloom/store';
import { useStore } from '../src/index.js';

type CounterState = {
  count: number;
  increment: () => void;
};

type NamedCounterState = {
  count: number;
  name: string;
  increment: () => void;
};

type NamedCounterWithSetNameState = {
  count: number;
  name: string;
  setName: (n: string) => void;
  increment: () => void;
};

type ItemsState = {
  items: number[];
  setItems: (items: number[]) => void;
};

type ItemsWithAddState = {
  items: number[];
  addItem: (n: number) => void;
};

describe('useStore', () => {
  describe('without selector', () => {
    it('returns full state as a ref', () => {
      const scope = effectScope();
      const store = createStore<CounterState>((set) => ({
        count: 0,
        increment: () => {
          set((s) => ({ count: s.count + 1 }));
        },
      }));

      const ref = scope.run(() => useStore(store))!;
      expect(ref.value.count).toBe(0);

      scope.stop();
      store.destroy();
    });

    it('updates ref when state changes', () => {
      const scope = effectScope();
      const store = createStore<CounterState>((set) => ({
        count: 0,
        increment: () => {
          set((s) => ({ count: s.count + 1 }));
        },
      }));

      const ref = scope.run(() => useStore(store))!;
      store.getState().increment();
      expect(ref.value.count).toBe(1);

      scope.stop();
      store.destroy();
    });

    it('unsubscribes on scope dispose', () => {
      const scope = effectScope();
      const store = createStore<CounterState>((set) => ({
        count: 0,
        increment: () => {
          set((s) => ({ count: s.count + 1 }));
        },
      }));

      const ref = scope.run(() => useStore(store))!;
      expect(ref.value.count).toBe(0);

      scope.stop();

      store.getState().increment();
      expect(ref.value.count).toBe(0);

      store.destroy();
    });
  });

  describe('with selector', () => {
    it('returns selected value as a ref', () => {
      const scope = effectScope();
      const store = createStore<NamedCounterState>((set) => ({
        count: 0,
        name: 'Alice',
        increment: () => {
          set((s) => ({ count: s.count + 1 }));
        },
      }));

      const ref = scope.run(() => useStore(store, (s) => s.count))!;
      expect(ref.value).toBe(0);

      scope.stop();
      store.destroy();
    });

    it('updates ref when selected value changes', () => {
      const scope = effectScope();
      const store = createStore<NamedCounterState>((set) => ({
        count: 0,
        name: 'Alice',
        increment: () => {
          set((s) => ({ count: s.count + 1 }));
        },
      }));

      const ref = scope.run(() => useStore(store, (s) => s.count))!;
      store.getState().increment();
      expect(ref.value).toBe(1);

      scope.stop();
      store.destroy();
    });

    it('does not update ref when unrelated state changes', () => {
      const scope = effectScope();
      const store = createStore<NamedCounterWithSetNameState>((set) => ({
        count: 0,
        name: 'Alice',
        setName: (n: string) => {
          set({ name: n });
        },
        increment: () => {
          set((s) => ({ count: s.count + 1 }));
        },
      }));

      const ref = scope.run(() => useStore(store, (s) => s.count))!;
      const initialRef = ref.value;

      store.getState().setName('Bob');
      // Count didn't change, so ref should not have been updated
      expect(ref.value).toBe(initialRef);

      scope.stop();
      store.destroy();
    });

    it('supports custom equality function', () => {
      const scope = effectScope();
      const store = createStore<ItemsState>((set) => ({
        items: [1, 2, 3],
        setItems: (items: number[]) => {
          set({ items });
        },
      }));

      // Custom equality: consider equal if same length
      const ref = scope.run(() =>
        useStore(
          store,
          (s) => s.items,
          (a, b) => a.length === b.length,
        ),
      )!;

      expect(ref.value).toEqual([1, 2, 3]);

      // Same length, different items — should NOT update
      store.getState().setItems([4, 5, 6]);
      expect(ref.value).toEqual([1, 2, 3]);

      // Different length — should update
      store.getState().setItems([1, 2]);
      expect(ref.value).toEqual([1, 2]);

      scope.stop();
      store.destroy();
    });

    it('unsubscribes on scope dispose with selector', () => {
      const scope = effectScope();
      const store = createStore<CounterState>((set) => ({
        count: 0,
        increment: () => {
          set((s) => ({ count: s.count + 1 }));
        },
      }));

      const ref = scope.run(() => useStore(store, (s) => s.count))!;
      scope.stop();

      store.getState().increment();
      expect(ref.value).toBe(0);

      store.destroy();
    });

    it('handles derived computations from selector', () => {
      const scope = effectScope();
      const store = createStore<ItemsWithAddState>((set) => ({
        items: [1, 2, 3, 4, 5],
        addItem: (n: number) => {
          set((s) => ({ items: [...s.items, n] }));
        },
      }));

      const ref = scope.run(() => useStore(store, (s) => s.items.length))!;

      expect(ref.value).toBe(5);

      store.getState().addItem(6);
      expect(ref.value).toBe(6);

      scope.stop();
      store.destroy();
    });
  });

  describe('with Subscribable (non-store)', () => {
    it('works with a raw signal', () => {
      const scope = effectScope();
      const s = signal(42);

      const ref = scope.run(() => useStore(s))!;
      expect(ref.value).toBe(42);

      s.set(100);
      expect(ref.value).toBe(100);

      scope.stop();
    });

    it('works with a raw signal and selector', () => {
      const scope = effectScope();
      const s = signal({ x: 10, y: 20 });

      const ref = scope.run(() => useStore(s, (v) => v.x))!;
      expect(ref.value).toBe(10);

      s.set({ x: 30, y: 40 });
      expect(ref.value).toBe(30);

      scope.stop();
    });
  });
});
