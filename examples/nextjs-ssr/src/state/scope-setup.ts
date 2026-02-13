import { signal } from '@stateloom/core';
import { createServerScope } from '@stateloom/server';
import type { RedisClient } from '@stateloom/persist-redis';

/**
 * Shared signals that get scoped per request during SSR.
 */
export const pageTitle = signal('StateLoom SSR Demo');
export const visitCount = signal(0);
export const serverTimestamp = signal('');

/**
 * Server scope for managing per-request state isolation.
 * In production, this runs once on server startup.
 */
export const serverScope = createServerScope({
  ttl: 60_000,
  maxEntries: 1_000,
  onEvict: (id) => {
    console.log(`[stateloom] Evicted scope: ${id}`);
  },
});

/**
 * Mock Redis client for demonstration purposes.
 * In a real application, replace with an actual Redis client:
 *   import Redis from 'ioredis';
 *   export const redis = new Redis();
 */
export const mockRedisClient: RedisClient = (() => {
  const store = new Map<string, string>();
  return {
    get(key: string): Promise<string | null> {
      return Promise.resolve(store.get(key) ?? null);
    },
    set(key: string, value: string, ..._args: unknown[]): Promise<unknown> {
      store.set(key, value);
      return Promise.resolve('OK');
    },
    del(key: string): Promise<unknown> {
      store.delete(key);
      return Promise.resolve(1);
    },
  };
})();
