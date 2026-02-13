import { useCallback, useSyncExternalStore } from 'react';
import { snapshot, subscribe } from '@stateloom/proxy';
import type { Snapshot } from '@stateloom/proxy';

/**
 * Subscribe to an observable proxy's snapshot in a React component.
 *
 * Returns a deeply frozen, structurally shared snapshot of the proxy state.
 * The component re-renders when any tracked property of the proxy changes.
 *
 * @typeParam T - The proxy object type.
 * @param proxy - An observable proxy created by `observable()`.
 * @returns A deeply frozen `Snapshot<T>` of the proxy state.
 *
 * @example
 * ```tsx
 * import { observable } from '@stateloom/proxy';
 * import { useSnapshot } from '@stateloom/react/proxy';
 *
 * const state = observable({ count: 0, name: 'Alice' });
 *
 * function Display() {
 *   const snap = useSnapshot(state);
 *   return <div>{snap.name}: {snap.count}</div>;
 * }
 *
 * // Mutate directly — the component re-renders automatically
 * state.count++;
 * ```
 *
 * @remarks
 * - Snapshots use structural sharing — unchanged subtrees keep identical references.
 * - The snapshot is deeply frozen via `Object.freeze`.
 * - Uses `useSyncExternalStore` for concurrent rendering compatibility.
 * - The proxy's `subscribe` function fires on any nested mutation.
 *
 * @see {@link snapshot} from `@stateloom/proxy` for the snapshot creation logic
 * @see {@link observable} from `@stateloom/proxy` to create observable proxies
 */
export function useSnapshot<T extends object>(proxy: T): Snapshot<T> {
  const sub = useCallback((onStoreChange: () => void) => subscribe(proxy, onStoreChange), [proxy]);

  const getSnapshot = useCallback(() => snapshot(proxy), [proxy]);

  return useSyncExternalStore(sub, getSnapshot, getSnapshot);
}
