import { createScope, runInScope } from '@stateloom/core';
import type { Subscribable, Signal, Scope } from '@stateloom/core';

import type { TestScope } from './types.js';

/** Create a `TestScope` wrapping the given core scope. */
function wrapScope(coreScope: Scope): TestScope {
  let scope = coreScope;

  return {
    get scope(): Scope {
      return scope;
    },

    get<T>(subscribable: Subscribable<T>): T {
      return scope.get(subscribable);
    },

    set<T>(sig: Signal<T>, value: T): void {
      scope.set(sig, value);
    },

    fork(): TestScope {
      return wrapScope(scope.fork());
    },

    run<T>(fn: () => T): T {
      return runInScope(scope, fn);
    },

    reset(): void {
      scope = createScope();
    },

    serialize(): Record<string, unknown> {
      return scope.serialize();
    },
  };
}

/**
 * Create an isolated test scope for testing scoped state.
 *
 * Wraps the core `createScope()` / `runInScope()` APIs with a
 * `reset()` method that replaces the internal scope with a fresh
 * one — ideal for `beforeEach` / `afterEach` cleanup.
 *
 * @returns A new `TestScope`.
 *
 * @example
 * ```typescript
 * import { createTestScope } from '@stateloom/testing';
 * import { signal } from '@stateloom/core';
 *
 * const testScope = createTestScope();
 * const count = signal(0);
 *
 * testScope.set(count, 10);
 * testScope.get(count); // 10
 *
 * testScope.reset();
 * testScope.get(count); // 0 — reads global value
 * ```
 *
 * @example Forking a child scope
 * ```typescript
 * const parent = createTestScope();
 * const count = signal(0);
 * parent.set(count, 5);
 *
 * const child = parent.fork();
 * child.get(count); // 5 — inherited
 * child.set(count, 99);
 * parent.get(count); // 5 — parent unchanged
 * ```
 *
 * @remarks
 * - `reset()` creates a fresh `createScope()`. Previous scope state is discarded.
 * - `run()` delegates to `runInScope(scope, fn)`, making the scope the active scope.
 * - `fork()` returns a new `TestScope` wrapping the forked core scope.
 *
 * @see {@link TestScope} for the full interface
 */
export function createTestScope(): TestScope {
  return wrapScope(createScope());
}
