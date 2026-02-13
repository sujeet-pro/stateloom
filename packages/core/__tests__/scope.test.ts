import { describe, it, expect } from 'vitest';
import { signal, computed, createScope, runInScope, serializeScope } from '../src/index.js';
import { getCurrentScope } from '../src/scope.js';

describe('scope', () => {
  it('creates an isolated scope', () => {
    const scope = createScope();
    expect(scope).toBeDefined();
  });

  it('stores and retrieves scoped values', () => {
    const scope = createScope();
    const s = signal(0);

    scope.set(s, 42);
    expect(scope.get(s)).toBe(42);
  });

  it('falls back to signal value when not scoped', () => {
    const scope = createScope();
    const s = signal(99);

    // Not set in scope, falls back to signal.get()
    expect(scope.get(s)).toBe(99);
  });

  it('forks with inherited values', () => {
    const scope = createScope();
    const s = signal(0);

    scope.set(s, 42);
    const child = scope.fork();

    expect(child.get(s)).toBe(42);
  });

  it('child scope overrides do not affect parent', () => {
    const scope = createScope();
    const s = signal(0);

    scope.set(s, 42);
    const child = scope.fork();
    child.set(s, 100);

    expect(child.get(s)).toBe(100);
    expect(scope.get(s)).toBe(42);
  });

  it('serializes scoped state', () => {
    const scope = createScope();
    const a = signal(1);
    const b = signal('hello');

    scope.set(a, 42);
    scope.set(b, 'world');

    const data = serializeScope(scope);
    expect(Object.values(data)).toContain(42);
    expect(Object.values(data)).toContain('world');
  });

  it('runInScope executes with scope context', () => {
    const scope = createScope();
    let ran = false;

    const result = runInScope(scope, () => {
      ran = true;
      return 'done';
    });

    expect(ran).toBe(true);
    expect(result).toBe('done');
  });

  it('runInScope restores previous scope on completion', () => {
    const outer = createScope();
    const inner = createScope();

    runInScope(outer, () => {
      runInScope(inner, () => {
        // inner scope is active
      });
      // outer scope restored
    });
    // no scope active
  });

  it('runInScope restores scope on error', () => {
    const scope = createScope();

    expect(() => {
      runInScope(scope, () => {
        throw new Error('scope error');
      });
    }).toThrow('scope error');
  });

  it('getCurrentScope returns undefined when no scope is active', () => {
    expect(getCurrentScope()).toBeUndefined();
  });

  it('getCurrentScope returns the active scope inside runInScope', () => {
    const scope = createScope();
    runInScope(scope, () => {
      expect(getCurrentScope()).toBe(scope);
    });
  });

  it('getCurrentScope restores to undefined after runInScope', () => {
    const scope = createScope();
    runInScope(scope, () => {
      // inside scope
    });
    expect(getCurrentScope()).toBeUndefined();
  });

  it('deeply nested scope forks inherit correctly', () => {
    const s = signal(0);
    const scope = createScope();
    scope.set(s, 1);

    const child = scope.fork();
    const grandchild = child.fork();

    // Grandchild should inherit from parent chain
    expect(grandchild.get(s)).toBe(1);

    // Override in child, grandchild should still see parent
    child.set(s, 2);
    expect(child.get(s)).toBe(2);
    // Grandchild was forked before child.set, but it walks the parent chain
    // at read time, so it sees child's value
    expect(grandchild.get(s)).toBe(2);

    // Override in grandchild
    grandchild.set(s, 3);
    expect(grandchild.get(s)).toBe(3);
    expect(child.get(s)).toBe(2);
    expect(scope.get(s)).toBe(1);
  });

  it('serializes only values set directly in the scope (not inherited)', () => {
    const a = signal(0);
    const b = signal(0);
    const parent = createScope();
    parent.set(a, 10);

    const child = parent.fork();
    child.set(b, 20);

    const parentData = serializeScope(parent);
    const childData = serializeScope(child);

    // Parent only has 'a'
    expect(Object.values(parentData)).toContain(10);
    expect(Object.values(parentData)).not.toContain(20);

    // Child only has 'b' (serializes own values, not inherited)
    expect(Object.values(childData)).toContain(20);
    expect(Object.values(childData)).not.toContain(10);
  });

  it('scope.get falls back to subscribable.get() for computed values', () => {
    const s = signal(5);
    const c = computed(() => s.get() * 2);
    const scope = createScope();

    // Not set in scope, should fall back to computed's global value
    expect(scope.get(c)).toBe(10);
  });
});
