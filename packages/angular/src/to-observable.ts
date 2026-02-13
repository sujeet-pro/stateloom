import { Observable } from 'rxjs';
import type { Subscribable } from '@stateloom/core';

/**
 * Convert a StateLoom `Subscribable` to an RxJS `Observable`.
 *
 * The returned Observable emits the current value immediately on subscription
 * (similar to a `BehaviorSubject`) and then emits each subsequent change.
 * Unsubscribing from the Observable automatically unsubscribes from the
 * StateLoom source.
 *
 * This is a pure function — no Angular injection context required.
 *
 * @typeParam T - The type of the reactive value.
 * @param subscribable - The StateLoom reactive source to wrap.
 * @returns An RxJS Observable that mirrors the subscribable's value.
 *
 * @example
 * ```typescript
 * import { signal } from '@stateloom/core';
 * import { toObservable } from '@stateloom/angular';
 *
 * const count = signal(0);
 * const count$ = toObservable(count);
 *
 * count$.subscribe((value) => console.log(value));
 * // logs: 0 (immediately)
 *
 * count.set(1);
 * // logs: 1
 * ```
 *
 * @see {@link fromObservable} for the reverse direction (Observable → Subscribable)
 */
export function toObservable<T>(subscribable: Subscribable<T>): Observable<T> {
  return new Observable<T>((subscriber) => {
    subscriber.next(subscribable.get());
    const unsubscribe = subscribable.subscribe((value) => {
      subscriber.next(value);
    });
    return unsubscribe;
  });
}
