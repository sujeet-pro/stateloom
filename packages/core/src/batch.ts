import { startBatch, endBatch } from './graph.js';

/**
 * Coalesce multiple signal writes into a single notification cycle.
 *
 * All signals written inside the callback update their values immediately
 * (`.get()` returns the new value inside the batch), but dependent effects
 * and subscriber notifications are deferred until the batch completes.
 *
 * Batches can be nested. Only the outermost batch triggers flushing.
 *
 * @param fn - The function containing batched signal writes.
 *
 * @example Basic batching
 * ```typescript
 * import { signal, effect, batch } from '@stateloom/core';
 *
 * const firstName = signal('Alice');
 * const lastName = signal('Smith');
 *
 * effect(() => {
 *   console.log(`${firstName.get()} ${lastName.get()}`);
 * });
 * // Console: "Alice Smith"
 *
 * batch(() => {
 *   firstName.set('Bob');
 *   lastName.set('Jones');
 * });
 * // Console: "Bob Jones" — effect fires once, not twice
 * ```
 *
 * @example Nested batches
 * ```typescript
 * import { signal, batch } from '@stateloom/core';
 *
 * const a = signal(0);
 * const b = signal(0);
 *
 * batch(() => {
 *   a.set(1);
 *   batch(() => {
 *     b.set(2);
 *     // Inner batch end: nothing flushes yet
 *   });
 *   // Outer batch end: all notifications flush
 * });
 * ```
 *
 * @remarks
 * - Without `batch()`, each `signal.set()` triggers immediate synchronous
 *   re-execution of dependent effects. If you update multiple related signals,
 *   effects may see intermediate states. `batch()` prevents this by deferring
 *   all notifications and effects until the outermost batch completes.
 * - Values are updated immediately inside the batch — `signal.get()` returns
 *   the new value even before the batch completes.
 * - Subscriber notifications (`.subscribe()` callbacks) are also deferred.
 * - If `fn` throws, the batch still ends (via `finally`), and pending
 *   notifications/effects are flushed.
 *
 * @see {@link signal} for the reactive values that batch coalesces
 * @see {@link effect} for side effects deferred by batch
 */
export function batch(fn: () => void): void {
  startBatch();
  try {
    fn();
  } finally {
    endBatch();
  }
}
