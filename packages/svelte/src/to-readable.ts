import type { Subscribable } from '@stateloom/core';
import type { Readable } from 'svelte/store';

/**
 * Bridge a StateLoom `Subscribable<T>` to a Svelte-compatible `Readable<T>` store.
 *
 * Svelte's store contract requires the `subscribe` callback to be invoked
 * **immediately** with the current value. StateLoom's `subscribe()` only
 * fires on subsequent changes. This function bridges the gap by calling
 * `run(subscribable.get())` synchronously, then forwarding future changes
 * via `subscribable.subscribe(run)`.
 *
 * The returned object satisfies Svelte's `Readable` interface and works
 * with the `$store` auto-subscription syntax in `.svelte` files.
 *
 * @typeParam T - The type of the reactive value.
 * @param subscribable - A signal, computed, or any `Subscribable<T>` from StateLoom.
 * @returns A Svelte `Readable<T>` store that mirrors the subscribable's value.
 *
 * @example
 * ```typescript
 * import { signal } from '@stateloom/core';
 * import { toReadable } from '@stateloom/svelte';
 *
 * const count = signal(0);
 * const count$ = toReadable(count);
 *
 * // In a .svelte file: {$count$}
 * // Or manually:
 * const unsub = count$.subscribe((value) => console.log(value));
 * // Logs: 0 (immediately)
 * count.set(5);
 * // Logs: 5
 * unsub();
 * ```
 *
 * @remarks
 * - The immediate invocation ensures Svelte components receive the initial
 *   value during SSR and hydration without waiting for a change.
 * - Multiple subscribers each receive their own immediate call.
 * - Unsubscribing cleans up both the immediate invocation guard and the
 *   underlying StateLoom subscription.
 *
 * @see {@link toWritable} for writable signal bridging
 */
export function toReadable<T>(subscribable: Subscribable<T>): Readable<T> {
  return {
    subscribe(run: (value: T) => void): () => void {
      run(subscribable.get());
      return subscribable.subscribe(run);
    },
  };
}
