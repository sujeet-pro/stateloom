import {
  signal as angularSignal,
  inject,
  DestroyRef,
  type Signal as AngularSignal,
} from '@angular/core';
import type { Subscribable } from '@stateloom/core';
import type { ToAngularSignalOptions } from './types.js';

/**
 * Bridge a StateLoom `Subscribable` to an Angular `Signal`.
 *
 * Creates a read-only Angular signal that stays in sync with the
 * StateLoom source. The subscription is automatically cleaned up
 * when the component or injector is destroyed.
 *
 * **Must be called in an injection context** (component constructor,
 * `inject()` initializer, or `runInInjectionContext`).
 *
 * @typeParam T - The type of the reactive value.
 * @param subscribable - The StateLoom reactive source to bridge.
 * @param options - Optional configuration.
 * @returns A read-only Angular `Signal<T>` that mirrors the subscribable.
 *
 * @example
 * ```typescript
 * import { Component } from '@angular/core';
 * import { signal } from '@stateloom/core';
 * import { toAngularSignal } from '@stateloom/angular';
 *
 * const count = signal(0);
 *
 * @Component({
 *   template: '{{ count() }}',
 * })
 * export class CounterComponent {
 *   readonly count = toAngularSignal(count);
 * }
 * ```
 *
 * @remarks
 * - The Angular signal is initialized with `subscribable.get()`.
 * - Updates are pushed synchronously when the subscribable changes.
 * - The `equal` option controls Angular's change detection for the signal.
 *   Defaults to `Object.is`.
 * - Cleanup is automatic via `DestroyRef.onDestroy`.
 *
 * @see {@link toObservable} for bridging to RxJS Observable instead
 */
export function toAngularSignal<T>(
  subscribable: Subscribable<T>,
  options?: ToAngularSignalOptions<T>,
): AngularSignal<T> {
  const destroyRef = inject(DestroyRef);
  const sig = options?.equal
    ? angularSignal(subscribable.get(), { equal: options.equal })
    : angularSignal(subscribable.get());
  const unsubscribe = subscribable.subscribe((value) => {
    sig.set(value);
  });
  destroyRef.onDestroy(unsubscribe);
  return sig.asReadonly();
}
