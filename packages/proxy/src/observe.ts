import { effect } from '@stateloom/core';

/**
 * Create an auto-tracking side-effect that re-runs when accessed proxy
 * properties change.
 *
 * `observe` is built on the core `effect()` primitive. When `fn` accesses
 * properties on observable proxies, those reads are automatically tracked.
 * The function re-executes whenever a tracked property is mutated.
 *
 * @param fn - The side-effect function. Called immediately on creation, then
 *   re-executed whenever a tracked dependency changes. Unlike core `effect()`,
 *   `observe` does not support cleanup return values — return values are ignored.
 * @returns A dispose function that stops the observation permanently.
 *
 * @example Basic usage
 * ```typescript
 * import { observable, observe } from '@stateloom/proxy';
 *
 * const state = observable({ count: 0, name: 'Alice' });
 *
 * const dispose = observe(() => {
 *   // Only re-runs when `count` changes, not when `name` changes
 *   console.log('Count:', state.count);
 * });
 *
 * state.count = 1;  // re-runs observe callback
 * state.name = 'Bob';  // does NOT re-run (name wasn't accessed)
 *
 * dispose();  // stop observing
 * ```
 *
 * @example Tracking nested state
 * ```typescript
 * import { observable, observe } from '@stateloom/proxy';
 *
 * const state = observable({
 *   user: { name: 'Alice', age: 30 },
 * });
 *
 * observe(() => {
 *   console.log(state.user.name);
 * });
 *
 * state.user.name = 'Bob';  // re-runs
 * state.user.age = 31;      // does NOT re-run (age wasn't accessed)
 * ```
 *
 * @remarks
 * - Runs synchronously on creation. Re-executions are scheduled via microtask
 *   (consistent with core `effect()` behavior).
 * - Inside an explicit `batch()`, re-execution is deferred until the batch ends.
 * - Dependencies are tracked dynamically — conditional branches only track
 *   properties accessed in the taken path.
 * - `dispose()` is idempotent.
 *
 * @see {@link observable} for creating mutable proxy state
 * @see {@link snapshot} for immutable snapshots
 */
export function observe(fn: () => void): () => void {
  return effect(() => {
    fn();
    return undefined;
  });
}
