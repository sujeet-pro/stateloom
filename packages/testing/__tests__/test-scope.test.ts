import { describe, it, expect, beforeEach } from 'vitest';
import { signal } from '@stateloom/core';

import { createTestScope } from '../src/index.js';
import type { TestScope } from '../src/index.js';

describe('createTestScope', () => {
  let testScope: TestScope;

  beforeEach(() => {
    testScope = createTestScope();
  });

  it('creates a test scope with a valid core scope', () => {
    expect(testScope.scope).toBeDefined();
  });

  describe('get / set', () => {
    it('reads global value when nothing is scoped', () => {
      const count = signal(42);
      expect(testScope.get(count)).toBe(42);
    });

    it('reads scoped value after set', () => {
      const count = signal(0);
      testScope.set(count, 99);
      expect(testScope.get(count)).toBe(99);
    });

    it('does not affect global signal value', () => {
      const count = signal(0);
      testScope.set(count, 99);
      expect(count.get()).toBe(0);
    });
  });

  describe('fork', () => {
    it('inherits parent values', () => {
      const count = signal(0);
      testScope.set(count, 10);

      const child = testScope.fork();
      expect(child.get(count)).toBe(10);
    });

    it('does not propagate child changes to parent', () => {
      const count = signal(0);
      testScope.set(count, 10);

      const child = testScope.fork();
      child.set(count, 999);

      expect(child.get(count)).toBe(999);
      expect(testScope.get(count)).toBe(10);
    });

    it('returns a new TestScope instance', () => {
      const child = testScope.fork();
      expect(child).not.toBe(testScope);
      expect(child.scope).not.toBe(testScope.scope);
    });
  });

  describe('run', () => {
    it('returns the callback result', () => {
      const result = testScope.run(() => 42);
      expect(result).toBe(42);
    });

    it('executes the callback within the scope context', () => {
      const count = signal(0);
      testScope.set(count, 77);

      const value = testScope.run(() => testScope.get(count));
      expect(value).toBe(77);
    });
  });

  describe('reset', () => {
    it('replaces internal scope with a fresh one', () => {
      const count = signal(0);
      testScope.set(count, 100);
      expect(testScope.get(count)).toBe(100);

      testScope.reset();
      expect(testScope.get(count)).toBe(0);
    });

    it('creates a new scope object', () => {
      const scopeBefore = testScope.scope;
      testScope.reset();
      expect(testScope.scope).not.toBe(scopeBefore);
    });
  });

  describe('serialize', () => {
    it('returns empty object for fresh scope', () => {
      expect(testScope.serialize()).toEqual({});
    });

    it('includes scoped values', () => {
      const count = signal(0);
      testScope.set(count, 42);

      const serialized = testScope.serialize();
      const values = Object.values(serialized);
      expect(values).toContain(42);
    });
  });
});
