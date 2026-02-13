import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { createStore } from '@stateloom/store';
import { useStore } from '../src/store.js';

type CounterState = {
  count: number;
  name: string;
  increment: () => void;
  setName: (name: string) => void;
};

function createCounterStore() {
  return createStore<CounterState>((set) => ({
    count: 0,
    name: 'test',
    increment: () => {
      set((s) => ({ count: s.count + 1 }));
    },
    setName: (name: string) => {
      set({ name });
    },
  }));
}

describe('useStore', () => {
  describe('without selector', () => {
    it('returns the full store state', () => {
      const store = createCounterStore();
      const { result } = renderHook(() => useStore(store));

      expect(result.current.count).toBe(0);
      expect(result.current.name).toBe('test');
    });

    it('re-renders when state changes', () => {
      const store = createCounterStore();
      const { result } = renderHook(() => useStore(store));

      act(() => {
        result.current.increment();
      });
      expect(result.current.count).toBe(1);
    });

    it('re-renders on any state change', () => {
      const store = createCounterStore();
      const { result } = renderHook(() => useStore(store));

      act(() => {
        result.current.setName('updated');
      });
      expect(result.current.name).toBe('updated');
    });
  });

  describe('with selector', () => {
    it('returns the selected value', () => {
      const store = createCounterStore();
      const { result } = renderHook(() => useStore(store, (s) => s.count));

      expect(result.current).toBe(0);
    });

    it('re-renders when selected value changes', () => {
      const store = createCounterStore();
      const { result } = renderHook(() => useStore(store, (s) => s.count));

      act(() => {
        store.setState((s) => ({ count: s.count + 1 }));
      });
      expect(result.current).toBe(1);
    });

    it('does not re-render when unrelated state changes', () => {
      const store = createCounterStore();
      const renderCount = vi.fn();

      renderHook(() => {
        renderCount();
        return useStore(store, (s) => s.count);
      });

      const initialCallCount = renderCount.mock.calls.length;
      act(() => {
        store.setState({ name: 'changed' });
      });
      // count didn't change, so the selected value is the same primitive
      expect(renderCount).toHaveBeenCalledTimes(initialCallCount);
    });

    it('supports derived selectors', () => {
      const store = createCounterStore();
      const { result } = renderHook(() => useStore(store, (s) => s.count * 2));

      expect(result.current).toBe(0);
      act(() => {
        store.setState((s) => ({ count: s.count + 5 }));
      });
      expect(result.current).toBe(10);
    });
  });

  describe('with custom equality', () => {
    it('uses custom equality to prevent re-renders', () => {
      const store = createCounterStore();
      const renderCount = vi.fn();

      // Select an object — without custom equality, every state change
      // would cause a re-render because the selector returns a new object
      const shallowEqual = (a: { count: number }, b: { count: number }) => a.count === b.count;

      renderHook(() => {
        renderCount();
        return useStore(store, (s) => ({ count: s.count }), shallowEqual);
      });

      const initialCallCount = renderCount.mock.calls.length;

      // Change name — count selector returns same count, shallowEqual matches
      act(() => {
        store.setState({ name: 'changed' });
      });
      expect(renderCount).toHaveBeenCalledTimes(initialCallCount);
    });

    it('re-renders when custom equality detects change', () => {
      const store = createCounterStore();
      const shallowEqual = (a: { count: number }, b: { count: number }) => a.count === b.count;

      const { result } = renderHook(() =>
        useStore(store, (s) => ({ count: s.count }), shallowEqual),
      );

      expect(result.current.count).toBe(0);
      act(() => {
        store.setState((s) => ({ count: s.count + 1 }));
      });
      expect(result.current.count).toBe(1);
    });
  });

  describe('selector memoization', () => {
    it('returns cached selection when state reference is the same', () => {
      const store = createCounterStore();
      const selector = vi.fn((s: CounterState) => ({ count: s.count }));

      const { result, rerender } = renderHook(() => useStore(store, selector));

      const firstResult = result.current;
      rerender();
      // Same state reference should return cached selection
      expect(result.current).toBe(firstResult);
    });
  });

  describe('store switching', () => {
    it('subscribes to a new store when store reference changes', () => {
      const store1 = createCounterStore();
      const store2 = createStore<CounterState>((set) => ({
        count: 100,
        name: 'store2',
        increment: () => {
          set((s) => ({ count: s.count + 1 }));
        },
        setName: (name: string) => {
          set({ name });
        },
      }));

      const { result, rerender } = renderHook(({ store }) => useStore(store, (s) => s.count), {
        initialProps: { store: store1 },
      });

      expect(result.current).toBe(0);
      rerender({ store: store2 });
      expect(result.current).toBe(100);
    });
  });
});
