import type { Subscribable } from '@stateloom/core';

import type { CollectedValues, CollectOptions } from './types.js';

/**
 * Subscribe to a `Subscribable` and collect emitted values into an array.
 *
 * Returns an extended array with an `unsubscribe()` method. Values are
 * pushed on each emission. Use `includeInitial: true` to also capture
 * the current value via `get()` before subscribing.
 *
 * @typeParam T - The value type.
 * @param subscribable - The reactive source to collect from.
 * @param options - Collection options.
 * @returns An array of collected values with an `unsubscribe` method.
 *
 * @example
 * ```typescript
 * import { collectValues, mockSubscribable } from '@stateloom/testing';
 *
 * const mock = mockSubscribable(0);
 * const values = collectValues(mock);
 *
 * mock.emit(1);
 * mock.emit(2);
 * values; // [1, 2]
 * values.length; // 2
 * values.unsubscribe();
 * ```
 *
 * @example Including the initial value
 * ```typescript
 * const mock = mockSubscribable(10);
 * const values = collectValues(mock, { includeInitial: true });
 * values; // [10]
 *
 * mock.emit(20);
 * values; // [10, 20]
 * ```
 *
 * @remarks
 * - The returned value is a real `Array` extended with `unsubscribe`.
 * - Calling `unsubscribe()` is idempotent.
 * - Values are pushed synchronously as the subscribable emits.
 *
 * @see {@link CollectedValues} for the return type
 */
export function collectValues<T>(
  subscribable: Subscribable<T>,
  options?: CollectOptions,
): CollectedValues<T> {
  const values: T[] = [];

  if (options?.includeInitial === true) {
    values.push(subscribable.get());
  }

  const unsubscribe = subscribable.subscribe((value) => {
    values.push(value);
  });

  // SAFETY: Object.assign merges { unsubscribe } into values (a T[]), producing
  // T[] & { unsubscribe: () => void } which satisfies CollectedValues<T>.
  return Object.assign(values, { unsubscribe }) as CollectedValues<T>;
}
