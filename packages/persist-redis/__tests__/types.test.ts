import { describe, it, expectTypeOf } from 'vitest';
import type { RedisClient, RedisStorageOptions, StorageAdapter } from '../src/index.js';
import { redisStorage } from '../src/index.js';

describe('type-level tests', () => {
  it('redisStorage() return type satisfies StorageAdapter', () => {
    expectTypeOf(redisStorage).returns.toExtend<StorageAdapter>();
  });

  it('RedisClient.get returns Promise<string | null>', () => {
    expectTypeOf<RedisClient['get']>().returns.toEqualTypeOf<Promise<string | null>>();
  });

  it('RedisClient.set returns Promise<unknown>', () => {
    expectTypeOf<RedisClient['set']>().returns.toEqualTypeOf<Promise<unknown>>();
  });

  it('RedisClient.del returns Promise<unknown>', () => {
    expectTypeOf<RedisClient['del']>().returns.toEqualTypeOf<Promise<unknown>>();
  });

  it('RedisStorageOptions requires client', () => {
    expectTypeOf<RedisStorageOptions>().toHaveProperty('client');
    expectTypeOf<RedisStorageOptions['client']>().toEqualTypeOf<RedisClient>();
  });

  it('RedisStorageOptions prefix is optional string', () => {
    expectTypeOf<RedisStorageOptions['prefix']>().toEqualTypeOf<string | undefined>();
  });

  it('RedisStorageOptions ttl is optional number', () => {
    expectTypeOf<RedisStorageOptions['ttl']>().toEqualTypeOf<number | undefined>();
  });

  it('ioredis-shaped client structurally satisfies RedisClient', () => {
    type IoredisLike = {
      get(key: string): Promise<string | null>;
      set(key: string, value: string, ...args: unknown[]): Promise<'OK'>;
      del(key: string): Promise<number>;
    };
    expectTypeOf<IoredisLike>().toExtend<RedisClient>();
  });

  it('node-redis-shaped client structurally satisfies RedisClient', () => {
    type NodeRedisLike = {
      get(key: string): Promise<string | null>;
      set(key: string, value: string, ...args: unknown[]): Promise<string | null>;
      del(key: string): Promise<number>;
    };
    expectTypeOf<NodeRedisLike>().toExtend<RedisClient>();
  });
});
