import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { LruCache } from '../src/lru-cache.js';

describe('LruCache', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // --- Basic set/get ---

  it('stores and retrieves a value', () => {
    const cache = new LruCache<string>({ maxEntries: 10, ttl: 5_000 });
    cache.set('a', 'alpha');
    expect(cache.get('a')).toBe('alpha');
  });

  it('returns undefined for a missing key', () => {
    const cache = new LruCache<string>({ maxEntries: 10, ttl: 5_000 });
    expect(cache.get('missing')).toBeUndefined();
  });

  it('tracks size correctly', () => {
    const cache = new LruCache<string>({ maxEntries: 10, ttl: 5_000 });
    expect(cache.size).toBe(0);
    cache.set('a', 'alpha');
    expect(cache.size).toBe(1);
    cache.set('b', 'beta');
    expect(cache.size).toBe(2);
  });

  it('updates value for duplicate key', () => {
    const cache = new LruCache<string>({ maxEntries: 10, ttl: 5_000 });
    cache.set('a', 'alpha');
    cache.set('a', 'updated');
    expect(cache.get('a')).toBe('updated');
    expect(cache.size).toBe(1);
  });

  // --- LRU eviction ---

  it('evicts the least recently used entry at capacity', () => {
    const evicted: string[] = [];
    const cache = new LruCache<string>({
      maxEntries: 2,
      ttl: Infinity,
      onEvict: (key) => evicted.push(key),
    });

    cache.set('a', 'alpha');
    cache.set('b', 'beta');
    cache.set('c', 'gamma'); // evicts 'a' (oldest)

    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBe('beta');
    expect(cache.get('c')).toBe('gamma');
    expect(cache.size).toBe(2);
    expect(evicted).toEqual(['a']);
  });

  it('touch-on-get prevents eviction', () => {
    const evicted: string[] = [];
    const cache = new LruCache<string>({
      maxEntries: 2,
      ttl: Infinity,
      onEvict: (key) => evicted.push(key),
    });

    cache.set('a', 'alpha');
    cache.set('b', 'beta');
    cache.get('a'); // touch 'a', making 'b' the LRU
    cache.set('c', 'gamma'); // evicts 'b' (now the LRU)

    expect(cache.get('a')).toBe('alpha');
    expect(cache.get('b')).toBeUndefined();
    expect(evicted).toEqual(['b']);
  });

  it('handles capacity of 1', () => {
    const cache = new LruCache<string>({ maxEntries: 1, ttl: Infinity });
    cache.set('a', 'alpha');
    cache.set('b', 'beta');
    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBe('beta');
    expect(cache.size).toBe(1);
  });

  // --- TTL sweep ---

  it('sweeps expired entries', () => {
    const evicted: string[] = [];
    const cache = new LruCache<string>({
      maxEntries: 10,
      ttl: 5_000,
      onEvict: (key) => evicted.push(key),
    });

    cache.set('a', 'alpha');
    cache.set('b', 'beta');

    // Advance time past TTL
    vi.setSystemTime(1_000_000 + 6_000);
    cache.sweep(Date.now());

    expect(cache.size).toBe(0);
    expect(evicted).toContain('a');
    expect(evicted).toContain('b');
  });

  it('does not sweep non-expired entries', () => {
    const cache = new LruCache<string>({ maxEntries: 10, ttl: 5_000 });

    cache.set('a', 'alpha');

    // Advance time but not past TTL
    vi.setSystemTime(1_000_000 + 3_000);
    cache.sweep(Date.now());

    expect(cache.size).toBe(1);
    expect(cache.get('a')).toBe('alpha');
  });

  it('touch resets TTL on get', () => {
    const cache = new LruCache<string>({ maxEntries: 10, ttl: 5_000 });

    cache.set('a', 'alpha');

    // Advance 3s (not expired yet) and touch
    vi.setSystemTime(1_000_000 + 3_000);
    cache.get('a');

    // Advance to original TTL time — should still be alive due to touch
    vi.setSystemTime(1_000_000 + 6_000);
    cache.sweep(Date.now());

    expect(cache.size).toBe(1);

    // Advance to touched TTL expiry
    vi.setSystemTime(1_000_000 + 3_000 + 6_000);
    cache.sweep(Date.now());

    expect(cache.size).toBe(0);
  });

  it('Infinity TTL never expires', () => {
    const cache = new LruCache<string>({ maxEntries: 10, ttl: Infinity });
    cache.set('a', 'alpha');

    vi.setSystemTime(1_000_000 + 999_999_999);
    cache.sweep(Date.now());

    expect(cache.size).toBe(1);
  });

  // --- delete ---

  it('deletes an entry and fires onEvict', () => {
    const evicted: string[] = [];
    const cache = new LruCache<string>({
      maxEntries: 10,
      ttl: 5_000,
      onEvict: (key) => evicted.push(key),
    });

    cache.set('a', 'alpha');
    const result = cache.delete('a');

    expect(result).toBe(true);
    expect(cache.size).toBe(0);
    expect(cache.get('a')).toBeUndefined();
    expect(evicted).toEqual(['a']);
  });

  it('returns false when deleting a missing key', () => {
    const cache = new LruCache<string>({ maxEntries: 10, ttl: 5_000 });
    expect(cache.delete('missing')).toBe(false);
  });

  // --- clear ---

  it('clears all entries and fires onEvict for each', () => {
    const evicted: string[] = [];
    const cache = new LruCache<string>({
      maxEntries: 10,
      ttl: 5_000,
      onEvict: (key) => evicted.push(key),
    });

    cache.set('a', 'alpha');
    cache.set('b', 'beta');
    cache.set('c', 'gamma');
    cache.clear();

    expect(cache.size).toBe(0);
    expect(evicted).toHaveLength(3);
    expect(evicted).toContain('a');
    expect(evicted).toContain('b');
    expect(evicted).toContain('c');
  });

  it('clear on empty cache is a no-op', () => {
    const cache = new LruCache<string>({ maxEntries: 10, ttl: 5_000 });
    expect(() => {
      cache.clear();
    }).not.toThrow();
    expect(cache.size).toBe(0);
  });

  // --- onEvict callback ---

  it('passes both key and value to onEvict', () => {
    const evictions: [string, string][] = [];
    const cache = new LruCache<string>({
      maxEntries: 1,
      ttl: Infinity,
      onEvict: (key, value) => evictions.push([key, value]),
    });

    cache.set('a', 'alpha');
    cache.set('b', 'beta'); // evicts 'a'

    expect(evictions).toEqual([['a', 'alpha']]);
  });

  it('works without onEvict callback', () => {
    const cache = new LruCache<string>({ maxEntries: 1, ttl: Infinity });
    cache.set('a', 'alpha');
    cache.set('b', 'beta'); // evicts 'a' without onEvict
    expect(cache.size).toBe(1);
  });

  // --- Edge: update moves to head ---

  it('set on existing key moves it to head', () => {
    const evicted: string[] = [];
    const cache = new LruCache<string>({
      maxEntries: 2,
      ttl: Infinity,
      onEvict: (key) => evicted.push(key),
    });

    cache.set('a', 'alpha');
    cache.set('b', 'beta');
    cache.set('a', 'updated'); // moves 'a' to head, 'b' is now LRU
    cache.set('c', 'gamma'); // evicts 'b'

    expect(cache.get('a')).toBe('updated');
    expect(cache.get('b')).toBeUndefined();
    expect(evicted).toEqual(['b']);
  });
});
