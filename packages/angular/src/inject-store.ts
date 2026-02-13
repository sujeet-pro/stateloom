import {
  signal as angularSignal,
  inject,
  DestroyRef,
  type Signal as AngularSignal,
} from '@angular/core';
import type { StoreApi } from '@stateloom/store';
import type { InjectStoreOptions } from './types.js';

/**
 * Inject a StateLoom store as an Angular `Signal`.
 *
 * Subscribes to the store and exposes its state (or a selected slice)
 * as a read-only Angular signal. The subscription is automatically
 * cleaned up when the component or injector is destroyed.
 *
 * **Must be called in an injection context** (component constructor,
 * `inject()` initializer, or `runInInjectionContext`).
 *
 * @typeParam T - The store state type.
 * @param store - The StateLoom store to subscribe to.
 * @returns A read-only Angular `Signal<T>` reflecting the full store state.
 *
 * @example
 * ```typescript
 * import { Component } from '@angular/core';
 * import { createStore } from '@stateloom/store';
 * import { injectStore } from '@stateloom/angular';
 *
 * const counterStore = createStore((set) => ({
 *   count: 0,
 *   increment: () => set((s) => ({ count: s.count + 1 })),
 * }));
 *
 * @Component({
 *   template: '{{ state().count }}',
 * })
 * export class CounterComponent {
 *   readonly state = injectStore(counterStore);
 * }
 * ```
 *
 * @remarks
 * - Without a selector, the signal updates on every state change.
 * - The `equal` option controls Angular's change detection. Defaults to `Object.is`.
 * - Cleanup is automatic via `DestroyRef.onDestroy`.
 *
 * @see {@link toAngularSignal} for bridging raw `Subscribable` values
 */
export function injectStore<T>(
  store: StoreApi<T>,
  options?: InjectStoreOptions<T>,
): AngularSignal<T>;

/**
 * Inject a selected slice of a StateLoom store as an Angular `Signal`.
 *
 * The selector function extracts a derived value from the store state.
 * The Angular signal only updates when the selected value changes
 * (compared with `Object.is` or the provided `equal` function).
 *
 * **Must be called in an injection context**.
 *
 * @typeParam T - The store state type.
 * @typeParam U - The selected value type.
 * @param store - The StateLoom store to subscribe to.
 * @param selector - Function that extracts a value from the store state.
 * @param options - Optional configuration.
 * @returns A read-only Angular `Signal<U>` reflecting the selected value.
 *
 * @example With selector
 * ```typescript
 * import { Component } from '@angular/core';
 * import { createStore } from '@stateloom/store';
 * import { injectStore } from '@stateloom/angular';
 *
 * const store = createStore((set) => ({
 *   count: 0,
 *   name: 'Alice',
 *   increment: () => set((s) => ({ count: s.count + 1 })),
 * }));
 *
 * @Component({
 *   template: '{{ count() }}',
 * })
 * export class CounterComponent {
 *   readonly count = injectStore(store, (s) => s.count);
 * }
 * ```
 *
 * @remarks
 * - The selector is called on every state change. Keep it cheap.
 * - The Angular signal skips updates when the selected value is equal
 *   to the previous one (using `Object.is` or the `equal` option).
 * - Cleanup is automatic via `DestroyRef.onDestroy`.
 */
export function injectStore<T, U>(
  store: StoreApi<T>,
  selector: (state: T) => U,
  options?: InjectStoreOptions<U>,
): AngularSignal<U>;

export function injectStore<T, U = T>(
  store: StoreApi<T>,
  selectorOrOptions?: ((state: T) => U) | InjectStoreOptions<T>,
  options?: InjectStoreOptions<U>,
): AngularSignal<U> {
  const destroyRef = inject(DestroyRef);

  const hasSelector = typeof selectorOrOptions === 'function';
  // SAFETY: hasSelector is true only when selectorOrOptions is a function,
  // so the cast to (state: T) => U is sound after the typeof check.
  const selector = hasSelector ? (selectorOrOptions as (state: T) => U) : undefined;
  // SAFETY: hasSelector is false here, so selectorOrOptions is not a function.
  // The only remaining overload type is InjectStoreOptions<U> | undefined.
  const resolvedOptions = hasSelector
    ? options
    : (selectorOrOptions as InjectStoreOptions<U> | undefined);
  const equal = resolvedOptions?.equal;

  const initialState = store.getState();
  // SAFETY: When no selector is provided, U defaults to T via the implementation signature.
  // The double assertion is required because TypeScript cannot narrow the default generic.
  const initialValue = selector ? selector(initialState) : (initialState as unknown as U);

  const sig = equal ? angularSignal(initialValue, { equal }) : angularSignal(initialValue);

  let previousSelected = initialValue;

  const unsubscribe = store.subscribe((state) => {
    // SAFETY: When no selector is provided, U defaults to T (see implementation signature).
    const nextSelected = selector ? selector(state) : (state as unknown as U);
    if (!Object.is(nextSelected, previousSelected)) {
      previousSelected = nextSelected;
      sig.set(nextSelected);
    }
  });

  destroyRef.onDestroy(unsubscribe);
  return sig.asReadonly();
}
