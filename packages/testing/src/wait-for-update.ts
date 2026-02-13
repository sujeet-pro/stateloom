import type { Subscribable } from '@stateloom/core';

import type { WaitForUpdateOptions } from './types.js';

/**
 * Wait for the next emission from a `Subscribable`.
 *
 * Subscribes to the source and resolves the returned promise with
 * the first emitted value. Automatically unsubscribes after resolution
 * or rejection. Rejects if no value is emitted within the timeout.
 *
 * @typeParam T - The value type.
 * @param subscribable - The reactive source to wait on.
 * @param options - Wait options.
 * @returns A promise resolving with the next emitted value.
 *
 * @example
 * ```typescript
 * import { waitForUpdate, mockSubscribable } from '@stateloom/testing';
 *
 * const mock = mockSubscribable(0);
 *
 * // Schedule an emission, then await it
 * setTimeout(() => mock.emit(42), 10);
 * const value = await waitForUpdate(mock);
 * value; // 42
 * ```
 *
 * @example Custom timeout
 * ```typescript
 * const mock = mockSubscribable('pending');
 * // Rejects after 100ms if no emission
 * await waitForUpdate(mock, { timeout: 100 }); // throws
 * ```
 *
 * @remarks
 * - The promise resolves on the **first** emission only.
 * - Unsubscribes automatically after resolution or timeout rejection.
 * - The default timeout is 5000ms.
 */
export function waitForUpdate<T>(
  subscribable: Subscribable<T>,
  options?: WaitForUpdateOptions,
): Promise<T> {
  const timeout = options?.timeout ?? 5000;

  return new Promise<T>((resolve, reject) => {
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        unsubscribe();
        reject(new Error(`waitForUpdate timed out after ${String(timeout)}ms`));
      }
    }, timeout);

    const unsubscribe = subscribable.subscribe((value) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        unsubscribe();
        resolve(value);
      }
    });
  });
}
