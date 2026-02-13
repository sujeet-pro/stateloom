/**
 * Storage adapter contract for persist backends.
 *
 * Structural match for `StorageAdapter` from `@stateloom/persist`.
 * TypeScript structural typing ensures this is compatible without
 * requiring a runtime import of the persist package.
 */
export type StorageAdapter = {
  /** Read a value from storage. */
  getItem(key: string): string | null | Promise<string | null>;
  /** Write a value to storage. */
  setItem(key: string, value: string): void | Promise<void>;
  /** Remove a value from storage. */
  removeItem(key: string): void | Promise<void>;
};

/**
 * Minimal duck-typed Redis client interface.
 *
 * Designed to be structurally compatible with all major Redis clients
 * including `ioredis`, `redis` (node-redis), and `@upstash/redis`.
 * Consumers bring their own client — this package has zero runtime
 * Redis dependencies.
 *
 * @example
 * ```typescript
 * import Redis from 'ioredis';
 *
 * const client: RedisClient = new Redis();
 * ```
 *
 * @example
 * ```typescript
 * import { createClient } from 'redis';
 *
 * const client: RedisClient = await createClient().connect();
 * ```
 */
export type RedisClient = {
  /**
   * Read a value by key.
   *
   * @param key - The Redis key.
   * @returns The stored string, or `null` if not found.
   */
  get(key: string): Promise<string | null>;

  /**
   * Write a value by key, with optional extra arguments (e.g. `'EX', 60`).
   *
   * @param key - The Redis key.
   * @param value - The string value to store.
   * @param args - Additional arguments (e.g. TTL via `'EX', seconds`).
   * @returns Implementation-specific result (ignored).
   */
  set(key: string, value: string, ...args: unknown[]): Promise<unknown>;

  /**
   * Delete a key.
   *
   * @param key - The Redis key to remove.
   * @returns Implementation-specific result (ignored).
   */
  del(key: string): Promise<unknown>;
};

/**
 * Configuration options for {@link redisStorage}.
 *
 * @example
 * ```typescript
 * const options: RedisStorageOptions = {
 *   client: new Redis(),
 *   prefix: 'myapp:',
 *   ttl: 3600,
 * };
 * ```
 */
export type RedisStorageOptions = {
  /** The Redis client instance. Must satisfy the {@link RedisClient} interface. */
  readonly client: RedisClient;

  /**
   * Key prefix prepended to all storage keys.
   *
   * @defaultValue `'stateloom:'`
   */
  readonly prefix?: string;

  /**
   * Time-to-live in seconds for stored keys.
   * When set, keys are stored with a Redis `EX` expiry.
   * When omitted, keys persist indefinitely.
   */
  readonly ttl?: number;
};
