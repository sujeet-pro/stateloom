import type { Scope, Signal, Subscribable } from '@stateloom/core';
import type { ManagedScope } from './types.js';

/**
 * Thin wrapper around a core `Scope` that adds a unique identifier.
 *
 * Delegates all scope operations to the inner scope. Calling `fork()`
 * returns a plain `Scope` — grandchildren are not tracked by the server scope.
 */
export class ManagedScopeImpl implements ManagedScope {
  readonly id: string;
  readonly #inner: Scope;

  constructor(id: string, inner: Scope) {
    this.id = id;
    this.#inner = inner;
  }

  fork(): Scope {
    return this.#inner.fork();
  }

  get<T>(subscribable: Subscribable<T>): T {
    return this.#inner.get(subscribable);
  }

  set<T>(sig: Signal<T>, value: T): void {
    this.#inner.set(sig, value);
  }

  serialize(): Record<string, unknown> {
    return this.#inner.serialize();
  }
}
