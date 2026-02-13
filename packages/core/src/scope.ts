import type { Scope, Subscribable, Signal } from './types.js';

/** Currently active scope for `runInScope`. */
let currentScope: ScopeImpl | undefined;

/** Auto-incrementing counter for stable serialization keys. */
let scopeKeyCounter = 0;

/** Maps each subscribable to a unique serialization key. */
const scopeKeyMap = new WeakMap<Subscribable<unknown>, string>();

/** Get or create a stable serialization key for a subscribable. */
function getKeyFor(subscribable: Subscribable<unknown>): string {
  let key = scopeKeyMap.get(subscribable);
  if (key === undefined) {
    key = `__scope_${String(scopeKeyCounter++)}`;
    scopeKeyMap.set(subscribable, key);
  }
  return key;
}

/**
 * Scope implementation using a Map for scoped values and
 * optional parent scope for inheritance chains.
 */
class ScopeImpl implements Scope {
  readonly #values: Map<Subscribable<unknown>, unknown>;
  readonly #parent: ScopeImpl | undefined;

  constructor(parent?: ScopeImpl) {
    this.#values = new Map();
    this.#parent = parent;
  }

  fork(): Scope {
    return new ScopeImpl(this);
  }

  get<T>(subscribable: Subscribable<T>): T {
    if (this.#values.has(subscribable)) {
      // SAFETY: The Map stores values keyed by Subscribable<T>. The .has() guard
      // above confirms the entry exists, and we always store the value with the
      // matching Subscribable<T> key, so the retrieved value is T.
      return this.#values.get(subscribable) as T;
    }
    if (this.#parent !== undefined) {
      return this.#parent.get(subscribable);
    }
    return subscribable.get();
  }

  set<T>(sig: Signal<T>, value: T): void {
    // SAFETY: Signal<T> extends Subscribable<T>, so the upcast to
    // Subscribable<unknown> is safe. The Map key type is Subscribable<unknown>
    // to avoid a generic Map<K, V> with heterogeneous key types.
    this.#values.set(sig as Subscribable<unknown>, value);
  }

  serialize(): Record<string, unknown> {
    const result: Record<string, unknown> = {};
    for (const [subscribable, value] of this.#values) {
      result[getKeyFor(subscribable)] = value;
    }
    return result;
  }
}

/**
 * Create an isolated state scope for SSR.
 *
 * Each scope is an isolated state universe — signal values are scoped,
 * not global. Use scopes to prevent state leakage between concurrent
 * server-side requests.
 *
 * @returns A new empty scope.
 *
 * @example
 * ```typescript
 * import { createScope, runInScope, signal } from '@stateloom/core';
 *
 * const count = signal(0);
 * const scope = createScope();
 *
 * runInScope(scope, () => {
 *   scope.set(count, 42);
 *   scope.get(count); // 42
 * });
 *
 * count.get(); // 0 — global state unchanged
 * ```
 *
 * @remarks
 * - Scopes can be forked: `scope.fork()` creates a child scope inheriting parent values.
 * - Scopes are lightweight — they only store values that have been explicitly set.
 *
 * @see {@link runInScope} to execute code within a scope
 * @see {@link serializeScope} to serialize scoped state for hydration
 */
export function createScope(): Scope {
  return new ScopeImpl();
}

/**
 * Run a callback with the given scope as the active scope.
 *
 * During the callback, the scope is the "current" scope. Framework
 * adapters and middleware can use `getCurrentScope()` to access it.
 *
 * @typeParam T - The return type of the callback.
 * @param scope - The scope to activate.
 * @param fn - The function to execute within the scope.
 * @returns The return value of `fn`.
 *
 * @example
 * ```typescript
 * import { createScope, runInScope } from '@stateloom/core';
 *
 * const scope = createScope();
 * const result = runInScope(scope, () => {
 *   return 'scoped work done';
 * });
 * // result === 'scoped work done'
 * ```
 *
 * @remarks
 * - Scopes nest correctly. If `runInScope` is called inside another `runInScope`,
 *   the inner scope takes precedence and the outer scope is restored on exit.
 * - If `fn` throws, the previous scope is still restored (via `finally`).
 *
 * @see {@link createScope} to create a scope
 */
export function runInScope<T>(scope: Scope, fn: () => T): T {
  const prev = currentScope;
  // SAFETY: createScope() returns ScopeImpl (the only Scope implementation).
  // The public Scope interface hides implementation details, so we downcast here.
  currentScope = scope as ScopeImpl;
  try {
    return fn();
  } finally {
    currentScope = prev;
  }
}

/**
 * Serialize the scope's state for client transfer.
 *
 * Returns a plain object mapping serialization keys to values.
 * This is a convenience wrapper around `scope.serialize()`.
 *
 * @param scope - The scope to serialize.
 * @returns A record of serialized scope state.
 *
 * @example
 * ```typescript
 * import { createScope, serializeScope, signal } from '@stateloom/core';
 *
 * const count = signal(0);
 * const scope = createScope();
 * scope.set(count, 10);
 *
 * const data = serializeScope(scope);
 * // { __scope_0: 10 }
 * ```
 *
 * @see {@link createScope} to create a scope
 * @see {@link runInScope} to populate a scope
 */
export function serializeScope(scope: Scope): Record<string, unknown> {
  return scope.serialize();
}

/**
 * Get the currently active scope, if any.
 *
 * @returns The active scope set by `runInScope`, or `undefined` if no scope is active.
 *
 * @internal
 */
export function getCurrentScope(): Scope | undefined {
  return currentScope;
}
