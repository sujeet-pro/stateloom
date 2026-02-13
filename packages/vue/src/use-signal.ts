import { shallowRef, onScopeDispose } from 'vue';
import type { Ref } from 'vue';
import { effect, type Subscribable } from '@stateloom/core';

/**
 * Bridge a StateLoom `Subscribable<T>` to a Vue `Ref<T>`.
 *
 * Creates a `shallowRef` initialized with the source's current value
 * and uses a StateLoom `effect()` to track the source's dependencies.
 * The ref updates synchronously whenever the source value changes.
 * The effect is disposed automatically when the enclosing Vue effect
 * scope is disposed (component unmount).
 *
 * @typeParam T - The type of the reactive value.
 * @param source - Any `Subscribable<T>` — a signal, computed, store, or atom.
 * @returns A read-only Vue ref that stays in sync with the source.
 *
 * @example Basic usage with a signal
 * ```typescript
 * import { signal } from '@stateloom/core';
 * import { useSignal } from '@stateloom/vue';
 *
 * // In a component's setup()
 * const count = signal(0);
 * const countRef = useSignal(count);
 * // countRef.value === 0
 *
 * count.set(5);
 * // countRef.value === 5
 * ```
 *
 * @example With a computed signal
 * ```typescript
 * import { signal, computed } from '@stateloom/core';
 * import { useSignal } from '@stateloom/vue';
 *
 * const count = signal(0);
 * const doubled = computed(() => count.get() * 2);
 * const doubledRef = useSignal(doubled);
 * // doubledRef.value === 0
 *
 * count.set(3);
 * // doubledRef.value === 6
 * ```
 *
 * @remarks
 * - Must be called inside a Vue `setup()` function or effect scope.
 * - Uses `shallowRef` internally — nested objects are not deeply reactive.
 * - The returned ref is read-only at the type level to prevent accidental
 *   direct mutation. State should be updated via the source signal.
 * - Cleanup is automatic via `onScopeDispose`.
 * - Works with both signals and computed (uses `effect()` for full graph
 *   integration, not just `subscribe()`).
 *
 * @see {@link useStore} for store integration with selector memoization
 */
export function useSignal<T>(source: Subscribable<T>): Readonly<Ref<T>> {
  const value = shallowRef<T>(source.get());

  const dispose = effect(() => {
    value.value = source.get();
    return undefined;
  });

  onScopeDispose(dispose);

  return value;
}
