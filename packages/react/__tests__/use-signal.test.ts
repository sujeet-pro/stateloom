import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { signal, computed } from '@stateloom/core';
import { useSignal } from '../src/index.js';

describe('useSignal', () => {
  it('returns the current signal value', () => {
    const count = signal(42);
    const { result } = renderHook(() => useSignal(count));
    expect(result.current).toBe(42);
  });

  it('re-renders when signal value changes', () => {
    const count = signal(0);
    const { result } = renderHook(() => useSignal(count));

    expect(result.current).toBe(0);
    act(() => {
      count.set(5);
    });
    expect(result.current).toBe(5);
  });

  it('does not re-render when the same value is set', () => {
    const count = signal(0);
    const renderCount = vi.fn();

    renderHook(() => {
      renderCount();
      return useSignal(count);
    });

    const initialCallCount = renderCount.mock.calls.length;
    act(() => {
      count.set(0);
    });
    expect(renderCount).toHaveBeenCalledTimes(initialCallCount);
  });

  it('works with computed signals', () => {
    const count = signal(3);
    const doubled = computed(() => count.get() * 2);
    const { result } = renderHook(() => useSignal(doubled));

    expect(result.current).toBe(6);
    act(() => {
      count.set(10);
    });
    expect(result.current).toBe(20);
  });

  it('handles signal updates via update()', () => {
    const count = signal(0);
    const { result } = renderHook(() => useSignal(count));

    act(() => {
      count.update((n) => n + 1);
    });
    expect(result.current).toBe(1);
    act(() => {
      count.update((n) => n + 10);
    });
    expect(result.current).toBe(11);
  });

  it('works with string signals', () => {
    const name = signal('Alice');
    const { result } = renderHook(() => useSignal(name));

    expect(result.current).toBe('Alice');
    act(() => {
      name.set('Bob');
    });
    expect(result.current).toBe('Bob');
  });

  it('works with object signals', () => {
    const user = signal({ name: 'Alice', age: 30 });
    const { result } = renderHook(() => useSignal(user));

    expect(result.current).toEqual({ name: 'Alice', age: 30 });
    const newUser = { name: 'Bob', age: 25 };
    act(() => {
      user.set(newUser);
    });
    expect(result.current).toBe(newUser);
  });

  it('subscribes to a new signal when the signal reference changes', () => {
    const sig1 = signal(1);
    const sig2 = signal(2);

    const { result, rerender } = renderHook(({ s }) => useSignal(s), {
      initialProps: { s: sig1 },
    });

    expect(result.current).toBe(1);
    rerender({ s: sig2 });
    expect(result.current).toBe(2);

    // Old signal no longer triggers re-render
    act(() => {
      sig1.set(100);
    });
    expect(result.current).toBe(2);

    // New signal triggers re-render
    act(() => {
      sig2.set(200);
    });
    expect(result.current).toBe(200);
  });

  it('handles rapid successive updates', () => {
    const count = signal(0);
    const { result } = renderHook(() => useSignal(count));

    act(() => {
      count.set(1);
      count.set(2);
      count.set(3);
    });
    expect(result.current).toBe(3);
  });

  it('works with boolean signals', () => {
    const flag = signal(false);
    const { result } = renderHook(() => useSignal(flag));

    expect(result.current).toBe(false);
    act(() => {
      flag.set(true);
    });
    expect(result.current).toBe(true);
  });

  it('works with nullable signals', () => {
    const maybe = signal<string | null>(null);
    const { result } = renderHook(() => useSignal(maybe));

    expect(result.current).toBeNull();
    act(() => {
      maybe.set('hello');
    });
    expect(result.current).toBe('hello');
    act(() => {
      maybe.set(null);
    });
    expect(result.current).toBeNull();
  });

  it('handles a chain of computed signals', () => {
    const base = signal(2);
    const doubled = computed(() => base.get() * 2);
    const quadrupled = computed(() => doubled.get() * 2);

    const { result } = renderHook(() => useSignal(quadrupled));

    expect(result.current).toBe(8);
    act(() => {
      base.set(5);
    });
    expect(result.current).toBe(20);
  });
});
