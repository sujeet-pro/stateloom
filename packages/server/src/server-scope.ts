import { createScope } from '@stateloom/core';
import type { Scope, Signal, Subscribable } from '@stateloom/core';
import { LruCache } from './lru-cache.js';
import { ManagedScopeImpl } from './managed-scope.js';
import type { ManagedScope, ServerScope, ServerScopeOptions } from './types.js';

/** Default TTL: 5 minutes. */
const DEFAULT_TTL = 300_000;

/** Default maximum number of managed scopes. */
const DEFAULT_MAX_ENTRIES = 10_000;

/**
 * Create a memory-bounded server scope for long-running Node.js servers.
 *
 * Returns a {@link ServerScope} that wraps a root `Scope` from
 * `@stateloom/core`. Each `fork()` call creates a tracked child scope
 * with LRU eviction and TTL-based expiration, preventing memory leaks
 * from per-request scopes in Express/Fastify servers.
 *
 * @param options - Configuration for TTL, capacity, and eviction callbacks.
 * @returns A new server scope.
 *
 * @example
 * ```typescript
 * import { createServerScope } from '@stateloom/server';
 * import { signal, runInScope } from '@stateloom/core';
 *
 * const server = createServerScope({ ttl: 60_000, maxEntries: 1_000 });
 * const count = signal(0);
 *
 * // Per-request handler
 * const reqScope = server.fork();
 * runInScope(reqScope, () => {
 *   reqScope.set(count, 42);
 *   reqScope.get(count); // 42
 * });
 *
 * // Explicit cleanup
 * server.dispose(reqScope.id);
 *
 * // Shutdown
 * server.destroy();
 * ```
 *
 * @remarks
 * - TTL eviction is lazy — expired scopes are swept on the next `fork()` call,
 *   not via a background timer. This prevents blocking process exit in serverless.
 * - Managed scope IDs are monotonic (`ss_0`, `ss_1`, ...) for fast generation
 *   and deterministic test output.
 * - After `destroy()`, all methods throw to catch bugs early.
 *
 * @see {@link ServerScope} for the full interface
 * @see {@link ManagedScope} for the forked child type
 */
export function createServerScope(options?: ServerScopeOptions): ServerScope {
  const ttl = options?.ttl ?? DEFAULT_TTL;
  const maxEntries = options?.maxEntries ?? DEFAULT_MAX_ENTRIES;
  const onEvict = options?.onEvict;

  const root: Scope = createScope();
  let nextId = 0;
  let destroyed = false;

  const cacheOptions: {
    maxEntries: number;
    ttl: number;
    onEvict?: (key: string, value: ManagedScope) => void;
  } = { maxEntries, ttl };

  if (onEvict) {
    cacheOptions.onEvict = (key: string) => {
      onEvict(key);
    };
  }

  const cache = new LruCache<ManagedScope>(cacheOptions);

  function assertAlive(): void {
    if (destroyed) {
      throw new Error('ServerScope has been destroyed');
    }
  }

  const serverScope: ServerScope = {
    fork(): ManagedScope {
      assertAlive();

      // Lazy TTL sweep
      cache.sweep(Date.now());

      const id = `ss_${String(nextId++)}`;
      const inner = root.fork();
      const managed = new ManagedScopeImpl(id, inner);
      cache.set(id, managed);
      return managed;
    },

    getScope(id: string): ManagedScope | undefined {
      assertAlive();
      return cache.get(id);
    },

    dispose(id: string): boolean {
      assertAlive();
      return cache.delete(id);
    },

    get size(): number {
      return cache.size;
    },

    destroy(): void {
      assertAlive();
      cache.clear();
      destroyed = true;
    },

    get<T>(subscribable: Subscribable<T>): T {
      assertAlive();
      return root.get(subscribable);
    },

    set<T>(sig: Signal<T>, value: T): void {
      assertAlive();
      root.set(sig, value);
    },

    serialize(): Record<string, unknown> {
      assertAlive();
      return root.serialize();
    },
  };

  return serverScope;
}
