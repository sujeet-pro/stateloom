import type { Observable, Subscription } from 'rxjs';
import type { Subscribable } from '@stateloom/core';

/**
 * Convert an RxJS `Observable` into a StateLoom `Subscribable`.
 *
 * The returned `Subscribable` uses reference counting: it subscribes to
 * the source Observable when the first listener attaches and unsubscribes
 * when the last listener detaches. While no listeners are attached, the
 * subscribable holds the most recently received value (or the initial value).
 *
 * This is a pure function — no Angular injection context required.
 *
 * @typeParam T - The type of the observable's emitted values.
 * @param observable$ - The RxJS Observable to bridge.
 * @param initialValue - The value returned by `get()` before the Observable emits.
 * @returns A `Subscribable<T>` that mirrors the Observable's latest emission.
 *
 * @example
 * ```typescript
 * import { interval } from 'rxjs';
 * import { fromObservable } from '@stateloom/angular';
 *
 * const tick = fromObservable(interval(1000), 0);
 * tick.get(); // 0
 *
 * const unsub = tick.subscribe((value) => console.log(value));
 * // logs: 1, 2, 3, ... (each second)
 *
 * unsub(); // stops listening and unsubscribes from the interval
 * ```
 *
 * @remarks
 * - The source Observable is subscribed lazily on the first `subscribe()` call.
 * - `get()` always returns the latest emitted value (or `initialValue` if none).
 * - If the Observable completes, the subscribable retains its last value.
 * - If the Observable errors, the error is silently swallowed and the
 *   subscribable retains its last value. Use RxJS `catchError` to handle errors.
 *
 * @see {@link toObservable} for the reverse direction (Subscribable → Observable)
 */
export function fromObservable<T>(observable$: Observable<T>, initialValue: T): Subscribable<T> {
  let currentValue = initialValue;
  let subscription: Subscription | undefined;
  const listeners = new Set<(value: T) => void>();

  /** Subscribe to the source when the first listener attaches. */
  function connect(): void {
    if (subscription) return;
    subscription = observable$.subscribe({
      next(value) {
        currentValue = value;
        for (const listener of listeners) {
          listener(value);
        }
      },
      error() {
        // Errors are silently swallowed; the subscribable retains its last value.
        // Use RxJS catchError to handle errors upstream.
      },
    });
  }

  /** Unsubscribe from the source when the last listener detaches. */
  function disconnect(): void {
    if (listeners.size > 0 || !subscription) return;
    subscription.unsubscribe();
    subscription = undefined;
  }

  return {
    get(): T {
      return currentValue;
    },

    subscribe(callback: (value: T) => void): () => void {
      listeners.add(callback);
      connect();
      return () => {
        listeners.delete(callback);
        disconnect();
      };
    },
  };
}
