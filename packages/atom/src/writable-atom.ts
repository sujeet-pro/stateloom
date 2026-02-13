import type { AtomGetter, AtomSetter, WritableAtom } from './types.js';
import { registerAtom, ATOM_KIND } from './internals.js';
import { getDefaultScope } from './atom-scope.js';

/** Writable derived atom implementation. */
class WritableAtomImpl<Value, Args extends unknown[], Result> implements WritableAtom<
  Value,
  Args,
  Result
> {
  readonly #writeFn: (get: AtomGetter, set: AtomSetter, ...args: Args) => Result;

  constructor(
    read: ((get: AtomGetter) => Value) | null,
    writeFn: (get: AtomGetter, set: AtomSetter, ...args: Args) => Result,
  ) {
    this.#writeFn = writeFn;
    // SAFETY: The read/write functions are stored in the untyped config registry
    // as `unknown`-returning variants. The concrete Value/Args/Result types are
    // recovered when the scope resolves the atom. The widening is safe because
    // the functions are only called via their original typed references.
    registerAtom(this, {
      kind: ATOM_KIND.WRITABLE,
      read: read as ((get: AtomGetter) => unknown) | null,
      write: writeFn as (get: AtomGetter, set: AtomSetter, ...args: unknown[]) => unknown,
    });
  }

  get(): Value {
    return getDefaultScope().get(this);
  }

  subscribe(callback: (value: Value) => void): () => void {
    return getDefaultScope().sub(this, callback);
  }

  write(...args: Args): Result {
    const scope = getDefaultScope();
    const { get, set } = scope.makeGetterSetter();
    return this.#writeFn(get, set, ...args);
  }
}

/**
 * Create a derived atom with custom write logic.
 *
 * Writable atoms combine a read derivation (or `null` for write-only) with a
 * custom write function. The write function receives `get` and `set` helpers
 * to read and write other atoms.
 *
 * @typeParam Value - The type of the read value (or `null` for write-only).
 * @typeParam Args - Tuple type of arguments to the write function.
 * @typeParam Result - The return type of the write function.
 * @param read - The read derivation function, or `null` for write-only atoms.
 * @param write - The write function. Receives `get`, `set`, and any extra arguments.
 * @returns A writable derived atom.
 *
 * @example Write-only atom (action)
 * ```typescript
 * import { atom, writableAtom } from '@stateloom/atom';
 *
 * const countAtom = atom(0);
 * const incrementAtom = writableAtom(null, (get, set) => {
 *   set(countAtom, get(countAtom) + 1);
 * });
 *
 * incrementAtom.write(); // countAtom becomes 1
 * ```
 *
 * @example Write atom with arguments
 * ```typescript
 * import { atom, writableAtom } from '@stateloom/atom';
 *
 * const countAtom = atom(0);
 * const addAtom = writableAtom(null, (get, set, amount: number) => {
 *   set(countAtom, get(countAtom) + amount);
 * });
 *
 * addAtom.write(5); // countAtom becomes 5
 * ```
 *
 * @example Read + write atom
 * ```typescript
 * import { atom, writableAtom } from '@stateloom/atom';
 *
 * const celsiusAtom = atom(0);
 * const fahrenheitAtom = writableAtom(
 *   (get) => get(celsiusAtom) * 9 / 5 + 32,
 *   (get, set, fahrenheit: number) => {
 *     set(celsiusAtom, (fahrenheit - 32) * 5 / 9);
 *   },
 * );
 *
 * fahrenheitAtom.get();    // 32
 * fahrenheitAtom.write(212);
 * celsiusAtom.get();       // 100
 * ```
 *
 * @remarks
 * - Write-only atoms (`read: null`) always return `null` from `get()`.
 * - The `set` function in the write callback only accepts base atoms created
 *   by `atom()`. To trigger another writable atom's write, call its `write()`
 *   method directly.
 * - The write function executes synchronously. Side effects happen immediately.
 *
 * @see {@link atom} for writable base atoms
 * @see {@link derived} for read-only derived atoms
 */
export function writableAtom<Value, Args extends unknown[], Result>(
  read: ((get: AtomGetter) => Value) | null,
  write: (get: AtomGetter, set: AtomSetter, ...args: Args) => Result,
): WritableAtom<Value, Args, Result> {
  return new WritableAtomImpl(read, write);
}
