import { createSignal, onCleanup } from 'solid-js';
import type { Accessor } from 'solid-js';
import { effect } from '@stateloom/core';
import type { Subscribable } from '@stateloom/core';

/**
 * Subscribe to a reactive value (signal or computed) in a Solid component.
 *
 * Bridges any `Subscribable<T>` from `@stateloom/core` to Solid's
 * fine-grained reactivity via `createSignal`. The accessor updates
 * whenever the subscribable's value changes. The subscription is
 * automatically cleaned up when the enclosing reactive scope is disposed.
 *
 * @typeParam T - The type of the reactive value.
 * @param subscribable - A signal, computed, or any `Subscribable<T>` to subscribe to.
 * @returns A Solid accessor that reads the current value.
 *
 * @example
 * ```typescript
 * import { signal, computed } from '@stateloom/core';
 * import { useSignal } from '@stateloom/solid';
 *
 * const count = signal(0);
 * const doubled = computed(() => count.get() * 2);
 *
 * function Counter() {
 *   const value = useSignal(count);
 *   const double = useSignal(doubled);
 *   return <div>{value()} x 2 = {double()}</div>;
 * }
 * ```
 *
 * @remarks
 * - Uses `setValue(() => next)` to safely handle function-typed values.
 * - Uses StateLoom `effect()` internally for full reactive graph integration,
 *   ensuring computed signals propagate changes correctly.
 * - Also subscribes via `subscribe()` so raw `Subscribable` objects that
 *   don't participate in the reactive graph still trigger updates.
 * - Must be called within a Solid reactive context (component, `createRoot`, `createEffect`).
 *
 * @see {@link useStore} for store integration with optional selectors
 */
export function useSignal<T>(subscribable: Subscribable<T>): Accessor<T> {
  const [value, setValue] = createSignal<T>(subscribable.get(), {
    equals: false,
  });

  // Use core effect() for graph-integrated subscribables (signals, computed).
  // The effect tracks subscribable.get() as a dependency, so it re-runs
  // when the value changes in the reactive graph.
  const dispose = effect(() => {
    const next = subscribable.get();
    setValue(() => next);
    return undefined;
  });

  // Also subscribe for non-graph subscribables (plain Subscribable objects).
  // This is a no-op for graph-integrated subscribables since the effect
  // already handles updates, but ensures raw subscribables work correctly.
  const unsubscribe = subscribable.subscribe((next) => {
    setValue(() => next);
  });

  onCleanup(() => {
    dispose();
    unsubscribe();
  });

  return value;
}
