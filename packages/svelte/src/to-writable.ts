import type { Signal } from '@stateloom/core';
import type { Writable } from 'svelte/store';

/**
 * Bridge a StateLoom `Signal<T>` to a Svelte-compatible `Writable<T>` store.
 *
 * Combines the subscribe bridging of {@link toReadable} with `set` and
 * `update` methods that delegate to the underlying signal. The returned
 * object satisfies Svelte's `Writable` interface and works with the
 * `$store` auto-subscription syntax and two-way bindings in `.svelte` files.
 *
 * @typeParam T - The type of the signal's value.
 * @param signal - A writable `Signal<T>` from StateLoom.
 * @returns A Svelte `Writable<T>` store that mirrors and controls the signal.
 *
 * @example
 * ```typescript
 * import { signal } from '@stateloom/core';
 * import { toWritable } from '@stateloom/svelte';
 *
 * const count = signal(0);
 * const count$ = toWritable(count);
 *
 * count$.set(10);          // sets underlying signal to 10
 * count$.update((n) => n + 1); // signal is now 11
 *
 * // In a .svelte file: <input bind:value={$count$} />
 * ```
 *
 * @remarks
 * - `set()` and `update()` delegate directly to the underlying signal's
 *   methods. Changes propagate through the StateLoom reactive graph and
 *   are then forwarded to Svelte subscribers.
 * - The subscribe bridge calls `run` immediately with the current value,
 *   satisfying Svelte's store contract (see {@link toReadable}).
 * - Equality semantics are inherited from the signal — if the signal uses
 *   a custom `equals` function, `set()` with an "equal" value is a no-op.
 *
 * @see {@link toReadable} for read-only subscribable bridging
 */
export function toWritable<T>(signal: Signal<T>): Writable<T> {
  return {
    subscribe(run: (value: T) => void): () => void {
      run(signal.get());
      return signal.subscribe(run);
    },
    set(value: T): void {
      signal.set(value);
    },
    update(fn: (current: T) => T): void {
      signal.update(fn);
    },
  };
}
