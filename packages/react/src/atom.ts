import { useCallback, useSyncExternalStore } from 'react';
import type { Atom, AnyReadableAtom } from '@stateloom/atom';

/**
 * Subscribe to an atom's value and get a setter in a React component.
 *
 * Returns a `[value, set]` tuple, similar to `useState`. The component
 * re-renders when the atom's value changes.
 *
 * @typeParam T - The atom value type.
 * @param atom - A base atom created by `atom()`.
 * @returns A tuple of `[currentValue, setter]`.
 *
 * @example
 * ```tsx
 * import { atom } from '@stateloom/atom';
 * import { useAtom } from '@stateloom/react/atom';
 *
 * const countAtom = atom(0);
 *
 * function Counter() {
 *   const [count, setCount] = useAtom(countAtom);
 *   return <button onClick={() => setCount(count + 1)}>{count}</button>;
 * }
 * ```
 *
 * @remarks
 * - The setter is a stable reference (memoized on the atom identity).
 * - For read-only access, prefer {@link useAtomValue}.
 * - For write-only access, prefer {@link useSetAtom}.
 *
 * @see {@link useAtomValue} for read-only access
 * @see {@link useSetAtom} for write-only access
 */
export function useAtom<T>(atom: Atom<T>): [T, (value: T) => void] {
  const value = useAtomValue(atom);
  const set = useSetAtom(atom);
  return [value, set];
}

/**
 * Subscribe to an atom's value in a React component (read-only).
 *
 * Works with any readable atom: base atoms, derived atoms, and
 * writable atoms. The component re-renders when the value changes.
 *
 * @typeParam T - The atom value type.
 * @param atom - Any readable atom (base, derived, or writable).
 * @returns The current value of the atom.
 *
 * @example
 * ```tsx
 * import { atom, derived } from '@stateloom/atom';
 * import { useAtomValue } from '@stateloom/react/atom';
 *
 * const countAtom = atom(0);
 * const doubledAtom = derived((get) => get(countAtom) * 2);
 *
 * function Display() {
 *   const doubled = useAtomValue(doubledAtom);
 *   return <span>{doubled}</span>;
 * }
 * ```
 *
 * @remarks
 * - Uses `useSyncExternalStore` for concurrent rendering compatibility.
 * - Any `Subscribable<T>` (including raw signals) can be passed.
 *
 * @see {@link useAtom} for read-write access to base atoms
 */
export function useAtomValue<T>(atom: AnyReadableAtom<T>): T {
  const subscribe = useCallback(
    (onStoreChange: () => void) => atom.subscribe(onStoreChange),
    [atom],
  );

  const getSnapshot = useCallback(() => atom.get(), [atom]);

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/**
 * Get a stable setter function for an atom in a React component (write-only).
 *
 * The returned setter is memoized — it will not change as long as the
 * same atom is passed. This makes it safe to pass as a prop without
 * causing unnecessary re-renders.
 *
 * @typeParam T - The atom value type.
 * @param atom - A base atom created by `atom()`.
 * @returns A stable setter function `(value: T) => void`.
 *
 * @example
 * ```tsx
 * import { atom } from '@stateloom/atom';
 * import { useSetAtom } from '@stateloom/react/atom';
 *
 * const countAtom = atom(0);
 *
 * function IncrementButton() {
 *   const setCount = useSetAtom(countAtom);
 *   return <button onClick={() => setCount(1)}>Set to 1</button>;
 * }
 * ```
 *
 * @remarks
 * - The component does **not** subscribe to value changes. It will not
 *   re-render when the atom's value changes.
 * - For both read and write access, use {@link useAtom} instead.
 *
 * @see {@link useAtom} for read-write access
 * @see {@link useAtomValue} for read-only access
 */
export function useSetAtom<T>(atom: Atom<T>): (value: T) => void {
  return useCallback(
    (value: T) => {
      atom.set(value);
    },
    [atom],
  );
}
