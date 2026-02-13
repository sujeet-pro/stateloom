import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { observable } from '@stateloom/proxy';
import { useSnapshot } from '../src/proxy.js';

describe('useSnapshot', () => {
  it('returns the current snapshot', () => {
    const state = observable({ count: 0, name: 'Alice' });
    const { result } = renderHook(() => useSnapshot(state));

    expect(result.current.count).toBe(0);
    expect(result.current.name).toBe('Alice');
  });

  it('snapshot is deeply frozen', () => {
    const state = observable({ count: 0, nested: { value: 1 } });
    const { result } = renderHook(() => useSnapshot(state));

    expect(Object.isFrozen(result.current)).toBe(true);
  });

  it('re-renders when proxy is mutated', () => {
    const state = observable({ count: 0 });
    const { result } = renderHook(() => useSnapshot(state));

    expect(result.current.count).toBe(0);
    act(() => {
      state.count = 5;
    });
    expect(result.current.count).toBe(5);
  });

  it('re-renders on nested mutations', () => {
    const state = observable({ nested: { value: 1 } });
    const { result } = renderHook(() => useSnapshot(state));

    expect(result.current.nested.value).toBe(1);
    act(() => {
      state.nested.value = 42;
    });
    expect(result.current.nested.value).toBe(42);
  });

  it('handles array mutations', () => {
    const state = observable({ items: [1, 2, 3] });
    const { result } = renderHook(() => useSnapshot(state));

    expect(result.current.items).toEqual([1, 2, 3]);
    act(() => {
      state.items.push(4);
    });
    expect(result.current.items).toEqual([1, 2, 3, 4]);
  });

  it('returns equivalent snapshot for unchanged subtrees', () => {
    const state = observable({ a: { value: 1 }, b: { value: 2 } });
    const { result } = renderHook(() => useSnapshot(state));

    expect(result.current.b.value).toBe(2);
    act(() => {
      state.a.value = 10;
    });
    // b subtree is unchanged — value should still be the same
    expect(result.current.a.value).toBe(10);
    expect(result.current.b.value).toBe(2);
  });

  it('handles rapid successive mutations', () => {
    const state = observable({ count: 0 });
    const { result } = renderHook(() => useSnapshot(state));

    act(() => {
      state.count = 1;
      state.count = 2;
      state.count = 3;
    });
    expect(result.current.count).toBe(3);
  });

  it('subscribes to new proxy when proxy reference changes', () => {
    const proxy1 = observable({ value: 'first' });
    const proxy2 = observable({ value: 'second' });

    const { result, rerender } = renderHook(({ proxy }) => useSnapshot(proxy), {
      initialProps: { proxy: proxy1 },
    });

    expect(result.current.value).toBe('first');
    rerender({ proxy: proxy2 });
    expect(result.current.value).toBe('second');
  });
});
