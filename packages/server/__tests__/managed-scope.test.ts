import { describe, it, expect } from 'vitest';
import { createScope, signal } from '@stateloom/core';
import { ManagedScopeImpl } from '../src/managed-scope.js';

describe('ManagedScopeImpl', () => {
  function setup(id = 'ss_0') {
    const root = createScope();
    const inner = root.fork();
    const managed = new ManagedScopeImpl(id, inner);
    return { root, inner, managed };
  }

  // --- Identity ---

  it('exposes the id property', () => {
    const { managed } = setup('ss_42');
    expect(managed.id).toBe('ss_42');
  });

  // --- Delegation: get/set ---

  it('delegates get to inner scope', () => {
    const count = signal(0);
    const { managed, inner } = setup();
    inner.set(count, 10);
    expect(managed.get(count)).toBe(10);
  });

  it('delegates set to inner scope', () => {
    const count = signal(0);
    const { managed, inner } = setup();
    managed.set(count, 42);
    expect(inner.get(count)).toBe(42);
  });

  it('inherits values from parent scope', () => {
    const count = signal(0);
    const { root, managed } = setup();
    root.set(count, 99);
    expect(managed.get(count)).toBe(99);
  });

  it('child writes do not affect parent', () => {
    const count = signal(0);
    const { root, managed } = setup();
    root.set(count, 10);
    managed.set(count, 42);
    expect(root.get(count)).toBe(10);
    expect(managed.get(count)).toBe(42);
  });

  // --- Delegation: fork ---

  it('fork returns a plain Scope (not ManagedScope)', () => {
    const { managed } = setup();
    const child = managed.fork();
    expect(child).toBeDefined();
    // ManagedScopeImpl has 'id', plain Scope does not
    expect('id' in child).toBe(false);
  });

  it('forked grandchild inherits managed scope values', () => {
    const count = signal(0);
    const { managed } = setup();
    managed.set(count, 42);
    const grandchild = managed.fork();
    expect(grandchild.get(count)).toBe(42);
  });

  // --- Delegation: serialize ---

  it('delegates serialize to inner scope', () => {
    const count = signal(0);
    const { managed } = setup();
    managed.set(count, 42);
    const serialized = managed.serialize();
    expect(typeof serialized).toBe('object');
    // Should contain the scoped value
    const values = Object.values(serialized);
    expect(values).toContain(42);
  });

  it('serialize returns empty object for pristine scope', () => {
    const { managed } = setup();
    expect(managed.serialize()).toEqual({});
  });
});
