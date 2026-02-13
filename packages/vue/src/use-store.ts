import { shallowRef, onScopeDispose } from 'vue';
import type { Ref } from 'vue';
import { effect, type Subscribable } from '@stateloom/core';

/**
 * Bridge a StateLoom store (or any `Subscribable<T>`) to a Vue ref,
 * with optional selector memoization.
 *
 * Without a selector, returns a ref of the full state. With a selector,
 * derives a value from the state and only triggers Vue reactivity when
 * the derived value changes according to the equality function.
 *
 * @typeParam T - The full state type of the store.
 * @param store - Any `Subscribable<T>` — typically a `StoreApi<T>` from `@stateloom/store`.
 * @returns A read-only Vue ref of the full state.
 *
 * @example Full state
 * ```typescript
 * import { createStore } from '@stateloom/store';
 * import { useStore } from '@stateloom/vue';
 *
 * const store = createStore((set) => ({
 *   count: 0,
 *   increment: () => set((s) => ({ count: s.count + 1 })),
 * }));
 *
 * // In setup()
 * const state = useStore(store);
 * // state.value.count === 0
 * ```
 *
 * @see {@link useSignal} for raw signal bridging without selectors
 */
export function useStore<T>(store: Subscribable<T>): Readonly<Ref<T>>;

/**
 * Bridge a StateLoom store to a Vue ref with selector memoization.
 *
 * The selector extracts a derived value from the full state. The ref
 * only updates when the derived value changes according to the equality
 * function (`Object.is` by default). This prevents unnecessary Vue
 * re-renders when unrelated parts of the state change.
 *
 * @typeParam T - The full state type of the store.
 * @typeParam U - The derived (selected) value type.
 * @param store - Any `Subscribable<T>` — typically a `StoreApi<T>` from `@stateloom/store`.
 * @param selector - Function that extracts a derived value from the full state.
 * @param equals - Custom equality function for the derived value. Defaults to `Object.is`.
 * @returns A read-only Vue ref of the selected value.
 *
 * @example Selecting a slice
 * ```typescript
 * import { createStore } from '@stateloom/store';
 * import { useStore } from '@stateloom/vue';
 *
 * const store = createStore((set) => ({
 *   count: 0,
 *   name: 'Alice',
 *   increment: () => set((s) => ({ count: s.count + 1 })),
 * }));
 *
 * // In setup()
 * const count = useStore(store, (s) => s.count);
 * // count.value === 0 — only updates when count changes
 * ```
 *
 * @example Custom equality
 * ```typescript
 * import { useStore } from '@stateloom/vue';
 *
 * const items = useStore(
 *   store,
 *   (s) => s.items,
 *   (a, b) => a.length === b.length,
 * );
 * ```
 *
 * @remarks
 * - Must be called inside a Vue `setup()` function or effect scope.
 * - The selector should be a pure function — no side effects.
 * - Without a selector, behaves identically to `useSignal(store)`.
 * - Uses `shallowRef` internally — selected objects are not deeply reactive.
 * - Cleanup is automatic via `onScopeDispose`.
 * - Uses `effect()` for full StateLoom graph integration. Any reactive
 *   sources read by the selector are automatically tracked.
 *
 * @see {@link useSignal} for raw signal bridging
 */
export function useStore<T, U>(
  store: Subscribable<T>,
  selector: (state: T) => U,
  equals?: (a: U, b: U) => boolean,
): Readonly<Ref<U>>;

export function useStore<T, U = T>(
  store: Subscribable<T>,
  selector?: (state: T) => U,
  equals: (a: U, b: U) => boolean = Object.is,
): Readonly<Ref<U>> {
  // SAFETY: When no selector is provided, U defaults to T (from the overload).
  // The double assertion bridges T → U for the identity selector fallback.
  const select = selector ?? ((state: T) => state as unknown as U);
  let currentValue = select(store.get());
  const value = shallowRef<U>(currentValue);

  const dispose = effect(() => {
    const nextValue = select(store.get());
    if (!equals(currentValue, nextValue)) {
      currentValue = nextValue;
      value.value = nextValue;
    }
    return undefined;
  });

  onScopeDispose(dispose);

  return value;
}
