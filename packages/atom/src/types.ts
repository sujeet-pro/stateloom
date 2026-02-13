import type { Subscribable } from '@stateloom/core';

// ---- Getter / Setter for derived atom read/write functions ----

/**
 * Function to read an atom's current value within a derivation.
 *
 * Passed as the first argument to `derived()` and `writableAtom()` read/write
 * functions. When called inside a `derived()`, the read is automatically
 * tracked as a dependency — the derived atom re-derives when the dependency changes.
 *
 * @typeParam V - The value type of the atom being read.
 *
 * @example
 * ```typescript
 * import { atom, derived } from '@stateloom/atom';
 *
 * const countAtom = atom(0);
 * const doubled = derived((get) => get(countAtom) * 2);
 * ```
 */
export type AtomGetter = <V>(atom: Subscribable<V>) => V;

/**
 * Function to write a value to a base atom within a write derivation.
 *
 * Passed as the second argument to `writableAtom()` write functions.
 * Only accepts base atoms created by `atom()`.
 *
 * @typeParam V - The value type of the atom being written.
 *
 * @example
 * ```typescript
 * import { atom, writableAtom } from '@stateloom/atom';
 *
 * const countAtom = atom(0);
 * const incrementAtom = writableAtom(null, (get, set) => {
 *   set(countAtom, get(countAtom) + 1);
 * });
 * ```
 */
export type AtomSetter = <V>(atom: Atom<V>, value: V) => void;

// ---- Public atom types ----

/**
 * A writable atom that holds a value.
 *
 * Base atoms are the fundamental writable unit in the atom paradigm.
 * They hold an initial value, and their actual state lives in an `AtomScope`.
 * Atoms implement `Subscribable<T>` so they work directly with framework
 * adapters (`useAtom`, `useAtomValue`, etc.).
 *
 * @typeParam T - The type of value held by the atom.
 *
 * @example
 * ```typescript
 * import { atom } from '@stateloom/atom';
 *
 * const countAtom = atom(0);
 * countAtom.get();              // 0
 * countAtom.set(5);             // notifies dependents
 * countAtom.update((n) => n + 1); // 6
 * ```
 *
 * @see {@link atom} to create a base atom
 * @see {@link ReadonlyAtom} for derived read-only atoms
 */
export type Atom<T> = {
  /**
   * Set the atom's value in the default scope.
   *
   * @param value - The new value.
   */
  set(value: T): void;

  /**
   * Update the atom's value using a function of the current value.
   * Equivalent to `atom.set(fn(atom.get()))`.
   *
   * @param fn - A function that receives the current value and returns the new value.
   */
  update(fn: (current: T) => T): void;
} & Subscribable<T>;

/**
 * A read-only derived atom.
 *
 * Derived atoms compute their value from other atoms. Dependencies are
 * automatically tracked via the `get` function passed to the read callback.
 * When any dependency changes, the derived atom recomputes lazily on next read.
 *
 * @typeParam T - The type of the derived value.
 *
 * @example
 * ```typescript
 * import { atom, derived } from '@stateloom/atom';
 *
 * const countAtom = atom(0);
 * const doubled = derived((get) => get(countAtom) * 2);
 * doubled.get(); // 0
 * ```
 *
 * @see {@link derived} to create a derived atom
 * @see {@link Atom} for writable base atoms
 */
export type ReadonlyAtom<T> = Subscribable<T>;

/**
 * A derived atom with custom write logic.
 *
 * Writable atoms have a custom `write` function that can read and write
 * to other atoms, enabling actions and side effects. The read value may
 * be `null` for write-only atoms.
 *
 * @typeParam Value - The type of the read value (or `null` for write-only).
 * @typeParam Args - Tuple type of arguments to the write function.
 * @typeParam Result - The return type of the write function.
 *
 * @example
 * ```typescript
 * import { atom, writableAtom } from '@stateloom/atom';
 *
 * const countAtom = atom(0);
 * const incrementAtom = writableAtom(null, (get, set) => {
 *   set(countAtom, get(countAtom) + 1);
 * });
 * incrementAtom.write(); // count becomes 1
 * ```
 *
 * @see {@link writableAtom} to create a writable derived atom
 */
export type WritableAtom<Value, Args extends unknown[], Result> = {
  /**
   * Execute the atom's custom write function.
   *
   * @param args - Arguments passed to the write function.
   * @returns The result of the write function.
   */
  write(...args: Args): Result;
} & Subscribable<Value>;

/**
 * Any atom whose value can be read.
 *
 * @typeParam T - The value type. Defaults to `unknown`.
 */
export type AnyReadableAtom<T = unknown> =
  | Atom<T>
  | ReadonlyAtom<T>
  | WritableAtom<T, unknown[], unknown>;

/**
 * An isolated container for atom values.
 *
 * Atom scopes hold the actual values for atoms. Each scope maintains
 * its own set of signals — changes in one scope do not affect another.
 * Use scopes for SSR isolation (one scope per request) or testing.
 *
 * @example
 * ```typescript
 * import { atom, createAtomScope } from '@stateloom/atom';
 *
 * const countAtom = atom(0);
 * const scope = createAtomScope();
 *
 * scope.get(countAtom);          // 0
 * scope.set(countAtom, 5);
 * scope.get(countAtom);          // 5
 *
 * countAtom.get();               // 0 — default scope unchanged
 * ```
 *
 * @see {@link createAtomScope} to create a new scope
 */
export type AtomScope = {
  /**
   * Read an atom's value within this scope.
   *
   * @typeParam T - The value type of the atom.
   * @param atom - The atom to read.
   * @returns The atom's current value in this scope.
   */
  get<T>(atom: AnyReadableAtom<T>): T;

  /**
   * Set a base atom's value within this scope.
   *
   * @typeParam T - The value type of the atom.
   * @param atom - The base atom to write.
   * @param value - The new value.
   */
  set<T>(atom: Atom<T>, value: T): void;

  /**
   * Subscribe to an atom's value changes within this scope.
   *
   * @typeParam T - The value type of the atom.
   * @param atom - The atom to subscribe to.
   * @param callback - Called with the new value on each change.
   * @returns An unsubscribe function.
   */
  sub<T>(atom: AnyReadableAtom<T>, callback: (value: T) => void): () => void;
};
