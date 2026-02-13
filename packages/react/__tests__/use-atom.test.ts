import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { atom, derived } from '@stateloom/atom';
import { useAtom, useAtomValue, useSetAtom } from '../src/atom.js';

describe('useAtom', () => {
  it('returns current value and setter', () => {
    const countAtom = atom(0);
    const { result } = renderHook(() => useAtom(countAtom));

    expect(result.current[0]).toBe(0);
    expect(typeof result.current[1]).toBe('function');
  });

  it('re-renders when value changes via setter', () => {
    const countAtom = atom(0);
    const { result } = renderHook(() => useAtom(countAtom));

    act(() => {
      result.current[1](5);
    });
    expect(result.current[0]).toBe(5);
  });

  it('re-renders when value changes externally', () => {
    const countAtom = atom(0);
    const { result } = renderHook(() => useAtom(countAtom));

    act(() => {
      countAtom.set(10);
    });
    expect(result.current[0]).toBe(10);
  });

  it('setter is stable across re-renders', () => {
    const countAtom = atom(0);
    const { result, rerender } = renderHook(() => useAtom(countAtom));

    const setter1 = result.current[1];
    rerender();
    const setter2 = result.current[1];
    expect(setter1).toBe(setter2);
  });

  it('works with string atoms', () => {
    const nameAtom = atom('Alice');
    const { result } = renderHook(() => useAtom(nameAtom));

    expect(result.current[0]).toBe('Alice');
    act(() => {
      result.current[1]('Bob');
    });
    expect(result.current[0]).toBe('Bob');
  });

  it('handles multiple rapid updates', () => {
    const countAtom = atom(0);
    const { result } = renderHook(() => useAtom(countAtom));

    act(() => {
      result.current[1](1);
      result.current[1](2);
      result.current[1](3);
    });
    expect(result.current[0]).toBe(3);
  });
});

describe('useAtomValue', () => {
  it('returns the current atom value', () => {
    const countAtom = atom(42);
    const { result } = renderHook(() => useAtomValue(countAtom));

    expect(result.current).toBe(42);
  });

  it('re-renders when atom value changes', () => {
    const countAtom = atom(0);
    const { result } = renderHook(() => useAtomValue(countAtom));

    act(() => {
      countAtom.set(7);
    });
    expect(result.current).toBe(7);
  });

  it('works with derived atoms', () => {
    const countAtom = atom(3);
    const doubled = derived((get) => get(countAtom) * 2);

    const { result } = renderHook(() => useAtomValue(doubled));

    expect(result.current).toBe(6);
    act(() => {
      countAtom.set(10);
    });
    expect(result.current).toBe(20);
  });

  it('works with nullable atoms', () => {
    const maybe = atom<string | null>(null);
    const { result } = renderHook(() => useAtomValue(maybe));

    expect(result.current).toBeNull();
    act(() => {
      maybe.set('hello');
    });
    expect(result.current).toBe('hello');
  });
});

describe('useSetAtom', () => {
  it('returns a setter function', () => {
    const countAtom = atom(0);
    const { result } = renderHook(() => useSetAtom(countAtom));

    expect(typeof result.current).toBe('function');
  });

  it('setter updates the atom value', () => {
    const countAtom = atom(0);
    const { result: setResult } = renderHook(() => useSetAtom(countAtom));
    const { result: valueResult } = renderHook(() => useAtomValue(countAtom));

    act(() => {
      setResult.current(42);
    });
    expect(valueResult.current).toBe(42);
  });

  it('setter is stable across re-renders', () => {
    const countAtom = atom(0);
    const { result, rerender } = renderHook(() => useSetAtom(countAtom));

    const setter1 = result.current;
    rerender();
    const setter2 = result.current;
    expect(setter1).toBe(setter2);
  });

  it('does not cause re-render when atom value changes', () => {
    const countAtom = atom(0);
    let renderCount = 0;

    renderHook(() => {
      renderCount++;
      return useSetAtom(countAtom);
    });

    const initialCount = renderCount;
    act(() => {
      countAtom.set(5);
    });
    // useSetAtom does not subscribe to value changes
    expect(renderCount).toBe(initialCount);
  });
});
