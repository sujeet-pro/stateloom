import { describe, it, expect, vi, beforeEach } from 'vitest';
import { redisStorage } from '../src/index.js';
import type { RedisClient } from '../src/index.js';

function createMockClient(): RedisClient & {
  get: ReturnType<typeof vi.fn>;
  set: ReturnType<typeof vi.fn>;
  del: ReturnType<typeof vi.fn>;
} {
  return {
    get: vi.fn<(key: string) => Promise<string | null>>().mockResolvedValue(null),
    set: vi
      .fn<(key: string, value: string, ...args: unknown[]) => Promise<unknown>>()
      .mockResolvedValue('OK'),
    del: vi.fn<(key: string) => Promise<unknown>>().mockResolvedValue(1),
  };
}

describe('redisStorage', () => {
  let client: ReturnType<typeof createMockClient>;

  beforeEach(() => {
    client = createMockClient();
  });

  it('returns a valid StorageAdapter with getItem, setItem, removeItem', () => {
    const storage = redisStorage({ client });
    expect(typeof storage.getItem).toBe('function');
    expect(typeof storage.setItem).toBe('function');
    expect(typeof storage.removeItem).toBe('function');
  });

  // --- getItem ---

  describe('getItem', () => {
    it('delegates to client.get with default prefix', async () => {
      client.get.mockResolvedValue('stored-value');
      const storage = redisStorage({ client });

      const result = await storage.getItem('mykey');

      expect(client.get).toHaveBeenCalledWith('stateloom:mykey');
      expect(result).toBe('stored-value');
    });

    it('returns null when key does not exist', async () => {
      client.get.mockResolvedValue(null);
      const storage = redisStorage({ client });

      const result = await storage.getItem('missing');

      expect(result).toBeNull();
    });

    it('returns a Promise', () => {
      const storage = redisStorage({ client });
      const result = storage.getItem('key');
      expect(result).toBeInstanceOf(Promise);
    });
  });

  // --- setItem ---

  describe('setItem', () => {
    it('delegates to client.set with default prefix and no TTL', async () => {
      const storage = redisStorage({ client });

      await storage.setItem('mykey', 'myvalue');

      expect(client.set).toHaveBeenCalledWith('stateloom:mykey', 'myvalue');
    });

    it('passes EX and ttl when ttl is configured', async () => {
      const storage = redisStorage({ client, ttl: 3600 });

      await storage.setItem('mykey', 'myvalue');

      expect(client.set).toHaveBeenCalledWith('stateloom:mykey', 'myvalue', 'EX', 3600);
    });

    it('returns a Promise', () => {
      const storage = redisStorage({ client });
      const result = storage.setItem('key', 'value');
      expect(result).toBeInstanceOf(Promise);
    });
  });

  // --- removeItem ---

  describe('removeItem', () => {
    it('delegates to client.del with default prefix', async () => {
      const storage = redisStorage({ client });

      await storage.removeItem('mykey');

      expect(client.del).toHaveBeenCalledWith('stateloom:mykey');
    });

    it('returns a Promise', () => {
      const storage = redisStorage({ client });
      const result = storage.removeItem('key');
      expect(result).toBeInstanceOf(Promise);
    });
  });

  // --- prefix ---

  describe('prefix', () => {
    it('uses default prefix "stateloom:"', async () => {
      const storage = redisStorage({ client });

      await storage.getItem('k');
      await storage.setItem('k', 'v');
      await storage.removeItem('k');

      expect(client.get).toHaveBeenCalledWith('stateloom:k');
      expect(client.set).toHaveBeenCalledWith('stateloom:k', 'v');
      expect(client.del).toHaveBeenCalledWith('stateloom:k');
    });

    it('applies a custom prefix', async () => {
      const storage = redisStorage({ client, prefix: 'myapp:' });

      await storage.getItem('k');
      await storage.setItem('k', 'v');
      await storage.removeItem('k');

      expect(client.get).toHaveBeenCalledWith('myapp:k');
      expect(client.set).toHaveBeenCalledWith('myapp:k', 'v');
      expect(client.del).toHaveBeenCalledWith('myapp:k');
    });

    it('supports empty string prefix to disable namespacing', async () => {
      const storage = redisStorage({ client, prefix: '' });

      await storage.getItem('k');
      await storage.setItem('k', 'v');
      await storage.removeItem('k');

      expect(client.get).toHaveBeenCalledWith('k');
      expect(client.set).toHaveBeenCalledWith('k', 'v');
      expect(client.del).toHaveBeenCalledWith('k');
    });
  });

  // --- TTL ---

  describe('ttl', () => {
    it('omits EX when ttl is undefined', async () => {
      const storage = redisStorage({ client });

      await storage.setItem('k', 'v');

      expect(client.set).toHaveBeenCalledWith('stateloom:k', 'v');
      expect(client.set).not.toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        'EX',
        expect.anything(),
      );
    });

    it('passes small TTL values', async () => {
      const storage = redisStorage({ client, ttl: 1 });

      await storage.setItem('k', 'v');

      expect(client.set).toHaveBeenCalledWith('stateloom:k', 'v', 'EX', 1);
    });

    it('passes large TTL values', async () => {
      const storage = redisStorage({ client, ttl: 86400 });

      await storage.setItem('k', 'v');

      expect(client.set).toHaveBeenCalledWith('stateloom:k', 'v', 'EX', 86400);
    });
  });

  // --- error propagation ---

  describe('error propagation', () => {
    it('propagates client.get errors', async () => {
      const error = new Error('connection lost');
      client.get.mockRejectedValue(error);
      const storage = redisStorage({ client });

      await expect(storage.getItem('k')).rejects.toThrow('connection lost');
    });

    it('propagates client.set errors', async () => {
      const error = new Error('write failed');
      client.set.mockRejectedValue(error);
      const storage = redisStorage({ client });

      await expect(storage.setItem('k', 'v')).rejects.toThrow('write failed');
    });

    it('propagates client.del errors', async () => {
      const error = new Error('delete failed');
      client.del.mockRejectedValue(error);
      const storage = redisStorage({ client });

      await expect(storage.removeItem('k')).rejects.toThrow('delete failed');
    });
  });
});
