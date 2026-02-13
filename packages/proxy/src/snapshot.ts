import type { Snapshot } from './types.js';
import { canProxy, getProxyState, getRawTarget, isObservable } from './observable.js';
import { isRef } from './ref.js';

/**
 * Create an immutable, structurally-shared snapshot of an observable proxy.
 *
 * The snapshot is a deeply frozen plain object (or array) that mirrors the
 * current state of the proxy. Unchanged subtrees retain the **same reference**
 * between consecutive snapshots, enabling efficient equality checks in
 * framework adapters (e.g., React's `useSyncExternalStore`).
 *
 * @typeParam T - The observable object type.
 * @param proxy - An observable proxy created by `observable()`.
 * @returns A deeply frozen, read-only copy of the current state.
 *
 * @example Basic usage
 * ```typescript
 * import { observable, snapshot } from '@stateloom/proxy';
 *
 * const state = observable({ a: 1, b: { c: 2 } });
 *
 * const snap1 = snapshot(state);
 * // snap1 is deeply frozen: Object.isFrozen(snap1) === true
 *
 * state.a = 10;
 *
 * const snap2 = snapshot(state);
 * // snap2.a === 10
 * // snap2.b === snap1.b (structural sharing — b didn't change)
 * ```
 *
 * @example Array snapshots
 * ```typescript
 * import { observable, snapshot } from '@stateloom/proxy';
 *
 * const state = observable({ items: [1, 2, 3] });
 * const snap = snapshot(state);
 * // snap.items is a frozen array: Object.isFrozen(snap.items) === true
 * ```
 *
 * @remarks
 * - Snapshots are safe for React rendering (immutable, no proxy wrapper).
 * - Structural sharing means `===` checks on unchanged subtrees pass,
 *   allowing `React.memo` and selector memoization to skip re-renders.
 * - Each observable object caches its latest snapshot. If no mutations
 *   occurred since the last `snapshot()` call, the cached copy is returned.
 * - Ref-wrapped values are included in the snapshot as-is (not frozen).
 *
 * @see {@link observable} for creating mutable proxy state
 * @see {@link observe} for side effects that react to changes
 */
export function snapshot<T extends object>(proxy: T): Snapshot<T> {
  const raw = getRawTarget(proxy);
  // SAFETY: createSnapshot produces a frozen mirror of raw's shape; the Snapshot<T>
  // type recursively applies readonly which matches the frozen output.
  return createSnapshot(raw) as Snapshot<T>;
}

/**
 * Recursively create a frozen snapshot with structural sharing.
 *
 * @internal
 */
function createSnapshot(target: object): object {
  const state = getProxyState(target);

  // Cache hit: version unchanged (child-to-parent notification propagation
  // ensures parent version increments on any descendant mutation)
  if (state.cachedSnapshot !== undefined && state.snapshotVersion === state.version) {
    return state.cachedSnapshot;
  }

  const isArr = Array.isArray(target);
  // SAFETY: Arrays and plain objects are both indexable by string keys;
  // the double assertion is needed because [] is typed as never[] by default.
  const result: Record<string, unknown> = isArr ? ([] as unknown as Record<string, unknown>) : {};

  const keys = Object.keys(target);
  for (const key of keys) {
    // SAFETY: target is a plain object/array; indexing by string key from Object.keys is safe
    const value = (target as Record<string, unknown>)[key];

    if (isRef(value)) {
      // Ref values are included as-is
      result[key] = value;
    } else if (isObservable(value)) {
      // Already-proxied child: snapshot its raw target
      // SAFETY: isObservable confirmed value is an observable proxy (non-null object)
      result[key] = createSnapshot(getRawTarget(value as object));
    } else if (canProxy(value)) {
      // Raw child object that has proxy state (was accessed via proxy at least once)
      try {
        getProxyState(value);
        result[key] = createSnapshot(value);
      } catch {
        // No proxy state — deep freeze a copy
        result[key] = deepCopyFreeze(value);
      }
    } else {
      result[key] = value;
    }
  }

  Object.freeze(result);
  state.cachedSnapshot = result;
  state.snapshotVersion = state.version;

  return result;
}

/**
 * Deep copy and freeze a plain object that doesn't have proxy state.
 *
 * @internal
 */
function deepCopyFreeze(value: unknown): unknown {
  if (value === null || typeof value !== 'object') return value;
  if (isRef(value)) return value;

  const isArr = Array.isArray(value);
  // SAFETY: Same array-to-record widening as in createSnapshot
  const result: Record<string, unknown> = isArr ? ([] as unknown as Record<string, unknown>) : {};

  const keys = Object.keys(value);
  for (const key of keys) {
    // SAFETY: value is a non-null object (checked above); indexing by own key is safe
    result[key] = deepCopyFreeze((value as Record<string, unknown>)[key]);
  }

  return Object.freeze(result);
}
