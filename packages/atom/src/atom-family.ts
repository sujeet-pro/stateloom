/**
 * Create a memoized atom factory for parameterized atoms.
 *
 * Returns a function that creates a unique atom for each parameter value.
 * Repeated calls with the same parameter return the same atom instance.
 * Uses a `Map` internally, so parameters are compared with `SameValueZero`
 * (identity for objects, value equality for primitives).
 *
 * @typeParam Param - The type of the factory parameter.
 * @typeParam Result - The type of atom returned by the factory.
 * @param factory - A function that creates an atom for a given parameter.
 * @returns A memoized factory function.
 *
 * @example Basic atom family
 * ```typescript
 * import { atom, atomFamily } from '@stateloom/atom';
 *
 * interface Todo { id: string; text: string; done: boolean }
 *
 * const todoAtom = atomFamily((id: string) =>
 *   atom<Todo>({ id, text: '', done: false }),
 * );
 *
 * const todo1 = todoAtom('todo-1'); // Atom<Todo>
 * const todo2 = todoAtom('todo-2'); // Different atom
 * todoAtom('todo-1') === todo1;     // true — memoized
 * ```
 *
 * @example With numeric keys
 * ```typescript
 * import { atom, atomFamily } from '@stateloom/atom';
 *
 * const counterAtom = atomFamily((id: number) => atom(0));
 *
 * counterAtom(1).set(10);
 * counterAtom(2).set(20);
 * counterAtom(1).get(); // 10
 * ```
 *
 * @remarks
 * - Parameters are compared with `SameValueZero` (same as `Map.has()`).
 *   For object parameters, reference identity is used — use string keys
 *   or serialize objects to strings for stable lookups.
 * - Atoms are cached indefinitely. Use `atomFamily.remove(param)` (on the
 *   returned function) to evict an entry if needed.
 * - The factory function is called at most once per unique parameter.
 *
 * @see {@link atom} for base atoms
 * @see {@link derived} for derived atoms
 */
export function atomFamily<Param, Result>(
  factory: (param: Param) => Result,
): ((param: Param) => Result) & { remove(param: Param): boolean } {
  const cache = new Map<Param, Result>();

  const get = (param: Param): Result => {
    const existing = cache.get(param);
    if (existing !== undefined) return existing;
    const result = factory(param);
    cache.set(param, result);
    return result;
  };

  get.remove = (param: Param): boolean => {
    return cache.delete(param);
  };

  return get;
}
