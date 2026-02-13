import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { createScope, signal } from '@stateloom/core';
import type { Scope } from '@stateloom/core';
import { ScopeProvider, useScopeContext, useSignal } from '../src/index.js';

/** Helper to create a wrapper component for renderHook. */
function createScopeWrapper(scope: Scope) {
  return function ScopeWrapper({ children }: { children: React.ReactNode }) {
    return createElement(ScopeProvider, { scope, children });
  };
}

describe('ScopeProvider', () => {
  it('provides a scope to descendant components', () => {
    const scope = createScope();

    const { result } = renderHook(() => useScopeContext(), {
      wrapper: createScopeWrapper(scope),
    });

    expect(result.current).toBe(scope);
  });

  it('nested providers override parent scope', () => {
    const outerScope = createScope();
    const innerScope = createScope();

    function DoubleWrapper({ children }: { children: React.ReactNode }) {
      return createElement(ScopeProvider, {
        scope: outerScope,
        children: createElement(ScopeProvider, { scope: innerScope, children }),
      });
    }

    const { result } = renderHook(() => useScopeContext(), {
      wrapper: DoubleWrapper,
    });

    expect(result.current).toBe(innerScope);
  });
});

describe('useScopeContext', () => {
  it('returns null when no ScopeProvider is present', () => {
    const { result } = renderHook(() => useScopeContext());
    expect(result.current).toBeNull();
  });

  it('returns the provided scope', () => {
    const scope = createScope();
    const { result } = renderHook(() => useScopeContext(), {
      wrapper: createScopeWrapper(scope),
    });

    expect(result.current).toBe(scope);
  });
});

describe('useSignal with ScopeProvider', () => {
  it('reads global value without a scope', () => {
    const count = signal(42);
    const { result } = renderHook(() => useSignal(count));
    expect(result.current).toBe(42);
  });

  it('reads global value on client even with scope', () => {
    const count = signal(10);
    const scope = createScope();
    scope.set(count, 99);

    // On the client, useSignal reads from the global signal via getSnapshot,
    // not from the scope. The scope is only used for getServerSnapshot (SSR).
    const { result } = renderHook(() => useSignal(count), {
      wrapper: createScopeWrapper(scope),
    });

    // Client-side: reads the global value
    expect(result.current).toBe(10);
  });
});
