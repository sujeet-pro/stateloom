import type { Scope, Signal, Subscribable } from '@stateloom/core';

/**
 * Configuration options for a server scope.
 *
 * @example
 * ```typescript
 * import { createServerScope } from '@stateloom/server';
 *
 * const scope = createServerScope({
 *   ttl: 60_000,       // 1 minute
 *   maxEntries: 5_000,
 *   onEvict: (id) => console.log(`Evicted scope: ${id}`),
 * });
 * ```
 */
export type ServerScopeOptions = {
  /**
   * Time-to-live in milliseconds before a managed scope is evicted.
   *
   * Eviction is lazy — expired scopes are swept on the next `fork()` call
   * rather than via a background timer. This avoids blocking process exit
   * in serverless environments.
   *
   * @defaultValue 300_000 (5 minutes)
   */
  readonly ttl?: number;

  /**
   * Maximum number of managed scopes before the least-recently-used
   * entry is evicted.
   *
   * @defaultValue 10_000
   */
  readonly maxEntries?: number;

  /**
   * Callback invoked whenever a managed scope is evicted.
   *
   * Fires on LRU overflow, TTL expiration, explicit `dispose()`,
   * and `destroy()`.
   *
   * @param scopeId - The ID of the evicted scope.
   */
  readonly onEvict?: (scopeId: string) => void;
};

/**
 * A managed child scope with a unique identifier.
 *
 * Created by {@link ServerScope.fork}. Delegates `get`/`set`/`serialize`
 * to its inner scope. Calling `fork()` on a `ManagedScope` returns a
 * plain `Scope` — grandchildren are not tracked by the server scope.
 *
 * @example
 * ```typescript
 * import { createServerScope } from '@stateloom/server';
 * import { signal } from '@stateloom/core';
 *
 * const server = createServerScope();
 * const child = server.fork();
 *
 * child.id;    // "ss_0"
 * child.set(signal(0), 42);
 * child.get(signal(0)); // 42
 * ```
 *
 * @see {@link ServerScope.fork} to create a managed scope
 */
export type ManagedScope = {
  /** Unique identifier for this managed scope (e.g., `"ss_0"`). */
  readonly id: string;
} & Scope;

/**
 * Memory-bounded scope manager for long-running Node.js servers.
 *
 * Wraps a root `Scope` from `@stateloom/core` and adds TTL-based eviction
 * and LRU capacity limits so forked per-request scopes don't leak memory.
 *
 * The server scope itself implements `Scope`, holding shared server state.
 * Forked children inherit parent values and can override them independently.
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
 * server.size; // 1
 * server.dispose(reqScope.id); // true
 * ```
 *
 * @see {@link createServerScope} to create a server scope
 * @see {@link ManagedScope} for the forked child type
 */
export type ServerScope = {
  /**
   * Create a tracked child scope.
   *
   * Performs a lazy TTL sweep, then evicts the LRU entry if at capacity.
   * The returned scope inherits parent values and is tracked for eviction.
   *
   * @returns A new managed scope with a unique ID.
   *
   * @throws Error if called after `destroy()`.
   */
  fork(): ManagedScope;

  /**
   * Retrieve a managed scope by its ID.
   *
   * Touches the entry (moves it to the head of the LRU list) to prevent
   * eviction.
   *
   * @param id - The scope ID.
   * @returns The managed scope, or `undefined` if not found or expired.
   *
   * @throws Error if called after `destroy()`.
   */
  getScope(id: string): ManagedScope | undefined;

  /**
   * Explicitly dispose of a managed scope.
   *
   * Removes the scope from the cache and fires the `onEvict` callback.
   *
   * @param id - The scope ID to dispose.
   * @returns `true` if the scope was found and removed, `false` otherwise.
   *
   * @throws Error if called after `destroy()`.
   */
  dispose(id: string): boolean;

  /** The number of currently tracked managed scopes. */
  readonly size: number;

  /**
   * Shut down the server scope.
   *
   * Clears all managed scopes (firing `onEvict` for each), then marks
   * the server scope as destroyed. All subsequent method calls will throw.
   */
  destroy(): void;

  /**
   * Read a subscribable's value within the root server scope.
   *
   * @typeParam T - The type of the subscribable's value.
   * @param subscribable - The reactive source to read.
   * @returns The value within the root scope.
   *
   * @throws Error if called after `destroy()`.
   */
  get<T>(subscribable: Subscribable<T>): T;

  /**
   * Set a signal's value within the root server scope.
   *
   * @typeParam T - The type of the signal's value.
   * @param sig - The signal to write.
   * @param value - The value to set.
   *
   * @throws Error if called after `destroy()`.
   */
  set<T>(sig: Signal<T>, value: T): void;

  /**
   * Serialize the root scope's state for client transfer.
   *
   * @returns A record of serialized scope state.
   *
   * @throws Error if called after `destroy()`.
   */
  serialize(): Record<string, unknown>;
} & Scope;
