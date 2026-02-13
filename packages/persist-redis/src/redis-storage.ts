import type { RedisStorageOptions, StorageAdapter } from './types.js';

/** Default key prefix applied when `prefix` is not specified. */
const DEFAULT_PREFIX = 'stateloom:';

/**
 * Create a Redis-backed storage adapter for `@stateloom/persist`.
 *
 * Accepts a user-provided Redis client (BYO pattern) that satisfies
 * the minimal {@link RedisClient} interface. Compatible with `ioredis`,
 * `redis` (node-redis), `@upstash/redis`, and similar clients.
 *
 * All operations are async — the persist middleware handles this
 * via its async hydration path.
 *
 * @param options - Redis storage configuration.
 * @returns An asynchronous `StorageAdapter` backed by Redis.
 *
 * @example Basic usage
 * ```typescript
 * import Redis from 'ioredis';
 * import { persist } from '@stateloom/persist';
 * import { redisStorage } from '@stateloom/persist-redis';
 *
 * const middleware = persist({
 *   key: 'app-state',
 *   storage: redisStorage({ client: new Redis() }),
 * });
 * ```
 *
 * @example With TTL and custom prefix
 * ```typescript
 * import { redisStorage } from '@stateloom/persist-redis';
 *
 * const storage = redisStorage({
 *   client: redisClient,
 *   prefix: 'myapp:state:',
 *   ttl: 3600, // 1 hour
 * });
 * ```
 */
export function redisStorage(options: RedisStorageOptions): StorageAdapter {
  const { client, ttl } = options;
  const prefix = options.prefix ?? DEFAULT_PREFIX;

  /** Build the full Redis key by prepending the prefix. */
  function prefixKey(key: string): string {
    return prefix + key;
  }

  return {
    async getItem(key: string): Promise<string | null> {
      return client.get(prefixKey(key));
    },

    async setItem(key: string, value: string): Promise<void> {
      if (ttl !== undefined) {
        await client.set(prefixKey(key), value, 'EX', ttl);
      } else {
        await client.set(prefixKey(key), value);
      }
    },

    async removeItem(key: string): Promise<void> {
      await client.del(prefixKey(key));
    },
  };
}
