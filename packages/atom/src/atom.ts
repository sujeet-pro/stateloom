import type { Atom } from './types.js';
import { registerAtom, ATOM_KIND } from './internals.js';
import { getDefaultScope } from './atom-scope.js';

/** Base atom implementation. Delegates to the default scope's signal. */
class AtomImpl<T> implements Atom<T> {
  constructor(init: T) {
    registerAtom(this, { kind: ATOM_KIND.BASE, init });
  }

  get(): T {
    return getDefaultScope().get(this);
  }

  set(value: T): void {
    getDefaultScope().set(this, value);
  }

  update(fn: (current: T) => T): void {
    this.set(fn(this.get()));
  }

  subscribe(callback: (value: T) => void): () => void {
    return getDefaultScope().sub(this, callback);
  }
}

/**
 * Create a base writable atom.
 *
 * Atoms are the fundamental unit of state in the atom paradigm. They hold
 * an initial value and their actual state lives in an `AtomScope`. The
 * convenience methods (`get`, `set`, `update`, `subscribe`) operate on
 * the default global scope.
 *
 * @typeParam T - The type of the value held by the atom.
 * @param initialValue - The initial value of the atom.
 * @returns A writable atom with `get()`, `set()`, `update()`, and `subscribe()` methods.
 *
 * @example Basic usage
 * ```typescript
 * import { atom } from '@stateloom/atom';
 *
 * const countAtom = atom(0);
 * countAtom.get();              // 0
 * countAtom.set(5);             // notifies dependents
 * countAtom.update((n) => n + 1); // 6
 * ```
 *
 * @example Explicit generic for complex types
 * ```typescript
 * import { atom } from '@stateloom/atom';
 *
 * interface User { name: string; age: number }
 * const userAtom = atom<User | null>(null);
 * ```
 *
 * @example With subscribe
 * ```typescript
 * import { atom } from '@stateloom/atom';
 *
 * const countAtom = atom(0);
 * const unsub = countAtom.subscribe((value) => {
 *   console.log('Count changed:', value);
 * });
 * countAtom.set(1); // logs "Count changed: 1"
 * unsub();
 * ```
 *
 * @remarks
 * - Atoms are **config objects** — their values live in an `AtomScope`, not
 *   in the atom itself. This enables SSR isolation (one scope per request).
 * - The convenience methods operate on the default global scope. For SSR,
 *   use `createAtomScope()` and call `scope.get(atom)` / `scope.set(atom, value)`.
 * - Equality is checked with `Object.is` by default.
 * - Atoms implement `Subscribable<T>` and work directly with framework adapters.
 *
 * @see {@link derived} for read-only derived atoms
 * @see {@link writableAtom} for atoms with custom write logic
 * @see {@link createAtomScope} for SSR isolation
 */
export function atom<T>(initialValue: T): Atom<T> {
  return new AtomImpl(initialValue);
}
