import { describe, it, expect } from 'vitest';
import { createRoot, useContext } from 'solid-js';
import { createScope } from '@stateloom/core';
import type { Scope } from '@stateloom/core';
import { ScopeContext, ScopeProvider, useScope } from '../src/index.js';

describe('useScope', () => {
  it('returns undefined without provider', () => {
    createRoot((dispose) => {
      const scope = useScope();
      expect(scope).toBeUndefined();
      dispose();
    });
  });
});

describe('ScopeProvider', () => {
  it('provides scope to children via useScope', () => {
    const testScope = createScope();
    let injected: Scope | undefined;

    createRoot((dispose) => {
      ScopeProvider({
        scope: testScope,
        get children() {
          injected = useScope();
          return null;
        },
      });

      expect(injected).toBe(testScope);
      dispose();
    });
  });

  it('provides scope readable via ScopeContext', () => {
    const testScope = createScope();
    let injected: Scope | undefined;

    createRoot((dispose) => {
      ScopeProvider({
        scope: testScope,
        get children() {
          injected = useContext(ScopeContext);
          return null;
        },
      });

      expect(injected).toBe(testScope);
      dispose();
    });
  });

  it('nested providers — innermost wins', () => {
    const outerScope = createScope();
    const innerScope = createScope();
    let injected: Scope | undefined;

    createRoot((dispose) => {
      ScopeProvider({
        scope: outerScope,
        get children() {
          return ScopeProvider({
            scope: innerScope,
            get children() {
              injected = useScope();
              return null;
            },
          });
        },
      });

      expect(injected).toBe(innerScope);
      dispose();
    });
  });

  it('outer scope is still accessible outside inner provider', () => {
    const outerScope = createScope();
    const innerScope = createScope();
    let outerInjected: Scope | undefined;
    let innerInjected: Scope | undefined;

    createRoot((dispose) => {
      ScopeProvider({
        scope: outerScope,
        get children() {
          outerInjected = useScope();
          ScopeProvider({
            scope: innerScope,
            get children() {
              innerInjected = useScope();
              return null;
            },
          });
          return null;
        },
      });

      expect(outerInjected).toBe(outerScope);
      expect(innerInjected).toBe(innerScope);
      dispose();
    });
  });
});

describe('ScopeContext', () => {
  it('default value is undefined', () => {
    createRoot((dispose) => {
      const value = useContext(ScopeContext);
      expect(value).toBeUndefined();
      dispose();
    });
  });
});
