import type { AtomGetter, ReadonlyAtom } from './types.js';
import { registerAtom, ATOM_KIND } from './internals.js';
import { getDefaultScope } from './atom-scope.js';

/** Derived atom implementation. Delegates to the default scope's computed. */
class DerivedImpl<T> implements ReadonlyAtom<T> {
  constructor(read: (get: AtomGetter) => T) {
    // SAFETY: The read function returns T, but the config stores it as `() => unknown`
    // because the config registry is untyped (stores heterogeneous atom configs).
    // The type is recovered when the scope resolves the atom.
    registerAtom(this, { kind: ATOM_KIND.DERIVED, read: read as (get: AtomGetter) => unknown });
  }

  get(): T {
    return getDefaultScope().get(this);
  }

  subscribe(callback: (value: T) => void): () => void {
    return getDefaultScope().sub(this, callback);
  }
}

/**
 * Create a read-only derived atom.
 *
 * The `read` function receives a `get` helper that reads other atoms and
 * automatically tracks them as dependencies. The derived atom recomputes
 * lazily when any dependency changes and the value is read.
 *
 * @typeParam T - The type of the derived value.
 * @param read - The derivation function. Receives `get` to read dependencies.
 *   Must be pure (no side effects). May be async (returns `Promise<T>`).
 * @returns A read-only atom whose value is derived from `read`.
 *
 * @example Basic derived atom
 * ```typescript
 * import { atom, derived } from '@stateloom/atom';
 *
 * const countAtom = atom(0);
 * const doubledAtom = derived((get) => get(countAtom) * 2);
 *
 * doubledAtom.get(); // 0
 * countAtom.set(5);
 * doubledAtom.get(); // 10
 * ```
 *
 * @example Multi-dependency
 * ```typescript
 * import { atom, derived } from '@stateloom/atom';
 *
 * const firstNameAtom = atom('Alice');
 * const lastNameAtom = atom('Smith');
 * const fullNameAtom = derived((get) => {
 *   return `${get(firstNameAtom)} ${get(lastNameAtom)}`;
 * });
 *
 * fullNameAtom.get(); // "Alice Smith"
 * ```
 *
 * @example Async derived atom
 * ```typescript
 * import { atom, derived } from '@stateloom/atom';
 *
 * const userIdAtom = atom(1);
 * const userAtom = derived(async (get) => {
 *   const id = get(userIdAtom);
 *   const res = await fetch(`/api/users/${id}`);
 *   return res.json();
 * });
 * ```
 *
 * @remarks
 * - **Lazy**: The read function only runs when the value is accessed and stale.
 * - **Memoized**: If dependencies haven't changed, the cached value is returned.
 * - **Glitch-free**: Diamond dependency graphs always see consistent state.
 * - Dependencies are tracked dynamically — conditional branches only track
 *   the atoms actually read.
 *
 * @see {@link atom} for writable base atoms
 * @see {@link writableAtom} for derived atoms with custom write logic
 */
export function derived<T>(read: (get: AtomGetter) => T): ReadonlyAtom<T> {
  return new DerivedImpl(read);
}
