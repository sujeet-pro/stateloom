import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { signal, runInScope, serializeScope } from '@stateloom/core';
import { createServerScope } from '../src/index.js';

describe('createServerScope', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // --- Creation ---

  it('creates a server scope with default options', () => {
    const scope = createServerScope();
    expect(scope).toBeDefined();
    expect(scope.size).toBe(0);
  });

  it('creates a server scope with custom options', () => {
    const scope = createServerScope({
      ttl: 60_000,
      maxEntries: 100,
      onEvict: () => {
        /* noop */
      },
    });
    expect(scope).toBeDefined();
    expect(scope.size).toBe(0);
  });

  // --- fork ---

  it('fork returns a ManagedScope with a unique id', () => {
    const scope = createServerScope();
    const child = scope.fork();
    expect(child.id).toBe('ss_0');
    expect(scope.size).toBe(1);
  });

  it('fork generates sequential ids', () => {
    const scope = createServerScope();
    const a = scope.fork();
    const b = scope.fork();
    const c = scope.fork();
    expect(a.id).toBe('ss_0');
    expect(b.id).toBe('ss_1');
    expect(c.id).toBe('ss_2');
  });

  it('forked scope inherits parent values', () => {
    const count = signal(0);
    const scope = createServerScope();
    scope.set(count, 42);

    const child = scope.fork();
    expect(child.get(count)).toBe(42);
  });

  it('forked scope writes are isolated from parent', () => {
    const count = signal(0);
    const scope = createServerScope();
    scope.set(count, 10);

    const child = scope.fork();
    child.set(count, 99);

    expect(scope.get(count)).toBe(10);
    expect(child.get(count)).toBe(99);
  });

  it('forked scope writes are isolated from siblings', () => {
    const count = signal(0);
    const scope = createServerScope();

    const a = scope.fork();
    const b = scope.fork();

    a.set(count, 1);
    b.set(count, 2);

    expect(a.get(count)).toBe(1);
    expect(b.get(count)).toBe(2);
  });

  // --- LRU eviction ---

  it('evicts the oldest scope when at capacity', () => {
    const evicted: string[] = [];
    const scope = createServerScope({
      maxEntries: 2,
      ttl: Infinity,
      onEvict: (id) => evicted.push(id),
    });

    const a = scope.fork(); // ss_0
    scope.fork(); // ss_1
    scope.fork(); // ss_2, evicts ss_0

    expect(scope.getScope(a.id)).toBeUndefined();
    expect(scope.size).toBe(2);
    expect(evicted).toEqual(['ss_0']);
  });

  it('getScope touches the entry, preventing eviction', () => {
    const evicted: string[] = [];
    const scope = createServerScope({
      maxEntries: 2,
      ttl: Infinity,
      onEvict: (id) => evicted.push(id),
    });

    const a = scope.fork(); // ss_0
    scope.fork(); // ss_1
    scope.getScope(a.id); // touch ss_0, making ss_1 the LRU
    scope.fork(); // ss_2, evicts ss_1

    expect(scope.getScope(a.id)).toBeDefined();
    expect(evicted).toEqual(['ss_1']);
  });

  // --- TTL eviction ---

  it('sweeps expired scopes on next fork', () => {
    const evicted: string[] = [];
    const scope = createServerScope({
      ttl: 5_000,
      maxEntries: 100,
      onEvict: (id) => evicted.push(id),
    });

    scope.fork(); // ss_0
    scope.fork(); // ss_1

    // Advance past TTL
    vi.setSystemTime(1_000_000 + 6_000);

    scope.fork(); // ss_2 — triggers sweep
    expect(evicted).toContain('ss_0');
    expect(evicted).toContain('ss_1');
    expect(scope.size).toBe(1); // only ss_2
  });

  it('non-expired scopes survive sweep', () => {
    const scope = createServerScope({ ttl: 10_000, maxEntries: 100 });

    scope.fork(); // ss_0

    // Advance but not past TTL
    vi.setSystemTime(1_000_000 + 5_000);

    scope.fork(); // ss_1 — triggers sweep
    expect(scope.size).toBe(2);
  });

  it('getScope touch resets TTL', () => {
    const evicted: string[] = [];
    const scope = createServerScope({
      ttl: 5_000,
      maxEntries: 100,
      onEvict: (id) => evicted.push(id),
    });

    const a = scope.fork(); // ss_0, expires at +5s

    // Advance 3s and touch
    vi.setSystemTime(1_000_000 + 3_000);
    scope.getScope(a.id); // resets TTL to +8s

    // Advance to original expiry time — ss_0 should survive (touched TTL is +8s)
    vi.setSystemTime(1_000_000 + 6_000);
    scope.fork(); // triggers sweep

    expect(evicted).not.toContain('ss_0');

    // Advance well past the touched TTL (+8s)
    vi.setSystemTime(1_000_000 + 15_000);
    scope.fork(); // triggers sweep — ss_0 and the +6s fork should be gone

    expect(evicted).toContain('ss_0');
  });

  // --- getScope ---

  it('returns the managed scope by id', () => {
    const scope = createServerScope();
    const child = scope.fork();
    const retrieved = scope.getScope(child.id);
    expect(retrieved).toBe(child);
  });

  it('returns undefined for unknown id', () => {
    const scope = createServerScope();
    expect(scope.getScope('ss_999')).toBeUndefined();
  });

  // --- dispose ---

  it('removes a scope and fires onEvict', () => {
    const evicted: string[] = [];
    const scope = createServerScope({
      onEvict: (id) => evicted.push(id),
    });

    const child = scope.fork();
    const result = scope.dispose(child.id);

    expect(result).toBe(true);
    expect(scope.size).toBe(0);
    expect(scope.getScope(child.id)).toBeUndefined();
    expect(evicted).toEqual([child.id]);
  });

  it('returns false when disposing an unknown id', () => {
    const scope = createServerScope();
    expect(scope.dispose('ss_999')).toBe(false);
  });

  // --- Root scope delegation (get/set/serialize) ---

  it('get/set delegates to root scope', () => {
    const count = signal(0);
    const scope = createServerScope();

    scope.set(count, 42);
    expect(scope.get(count)).toBe(42);
  });

  it('get returns global value when not set in scope', () => {
    const count = signal(7);
    const scope = createServerScope();
    expect(scope.get(count)).toBe(7);
  });

  it('serialize returns root scope state', () => {
    const count = signal(0);
    const scope = createServerScope();
    scope.set(count, 42);

    const serialized = scope.serialize();
    expect(Object.values(serialized)).toContain(42);
  });

  // --- Integration with core utilities ---

  it('works with runInScope', () => {
    const count = signal(0);
    const scope = createServerScope();
    const child = scope.fork();

    const result = runInScope(child, () => {
      child.set(count, 100);
      return child.get(count);
    });

    expect(result).toBe(100);
  });

  it('works with serializeScope', () => {
    const count = signal(0);
    const scope = createServerScope();
    const child = scope.fork();
    child.set(count, 55);

    const data = serializeScope(child);
    expect(Object.values(data)).toContain(55);
  });

  // --- destroy ---

  it('clears all managed scopes on destroy', () => {
    const evicted: string[] = [];
    const scope = createServerScope({
      onEvict: (id) => evicted.push(id),
    });

    scope.fork(); // ss_0
    scope.fork(); // ss_1
    scope.fork(); // ss_2

    scope.destroy();

    expect(evicted).toHaveLength(3);
    expect(evicted).toContain('ss_0');
    expect(evicted).toContain('ss_1');
    expect(evicted).toContain('ss_2');
  });

  it('throws on fork after destroy', () => {
    const scope = createServerScope();
    scope.destroy();
    expect(() => scope.fork()).toThrow('ServerScope has been destroyed');
  });

  it('throws on getScope after destroy', () => {
    const scope = createServerScope();
    scope.destroy();
    expect(() => scope.getScope('ss_0')).toThrow('ServerScope has been destroyed');
  });

  it('throws on dispose after destroy', () => {
    const scope = createServerScope();
    scope.destroy();
    expect(() => scope.dispose('ss_0')).toThrow('ServerScope has been destroyed');
  });

  it('throws on get after destroy', () => {
    const count = signal(0);
    const scope = createServerScope();
    scope.destroy();
    expect(() => scope.get(count)).toThrow('ServerScope has been destroyed');
  });

  it('throws on set after destroy', () => {
    const count = signal(0);
    const scope = createServerScope();
    scope.destroy();
    expect(() => {
      scope.set(count, 1);
    }).toThrow('ServerScope has been destroyed');
  });

  it('throws on serialize after destroy', () => {
    const scope = createServerScope();
    scope.destroy();
    expect(() => scope.serialize()).toThrow('ServerScope has been destroyed');
  });

  // --- Edge cases ---

  it('works with ttl: Infinity', () => {
    const scope = createServerScope({ ttl: Infinity });
    const child = scope.fork();

    vi.setSystemTime(1_000_000 + 999_999_999);
    scope.fork(); // triggers sweep, nothing should expire

    expect(scope.getScope(child.id)).toBeDefined();
  });

  it('works with maxEntries: Infinity', () => {
    const scope = createServerScope({ maxEntries: Infinity });
    for (let i = 0; i < 100; i++) {
      scope.fork();
    }
    expect(scope.size).toBe(100);
  });

  it('size reflects current tracked count', () => {
    const scope = createServerScope();
    expect(scope.size).toBe(0);

    const a = scope.fork();
    expect(scope.size).toBe(1);

    scope.fork();
    expect(scope.size).toBe(2);

    scope.dispose(a.id);
    expect(scope.size).toBe(1);
  });
});
