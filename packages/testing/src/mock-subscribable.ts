import type { MockSubscribable } from './types.js';

/**
 * Create a manually-controlled mock `Subscribable<T>`.
 *
 * The returned object structurally implements `Subscribable<T>` from
 * `@stateloom/core`, but does not participate in the reactive graph.
 * Use `emit()` to set the value and notify subscribers synchronously.
 *
 * @typeParam T - The value type.
 * @param initialValue - The initial value.
 * @returns A mock subscribable with manual control methods.
 *
 * @example
 * ```typescript
 * import { mockSubscribable } from '@stateloom/testing';
 *
 * const mock = mockSubscribable('hello');
 * const values: string[] = [];
 * mock.subscribe((v) => values.push(v));
 *
 * mock.emit('world');
 * values; // ['world']
 * mock.get(); // 'world'
 * ```
 *
 * @example Using reset to restore initial state
 * ```typescript
 * const mock = mockSubscribable(0);
 * mock.emit(42);
 * mock.get(); // 42
 *
 * mock.reset();
 * mock.get(); // 0
 * mock.getSubscriberCount(); // 0
 * ```
 *
 * @remarks
 * - Subscribers are notified synchronously in registration order.
 * - `reset()` clears all subscribers and restores the initial value.
 * - An unsubscribe function returned by `subscribe()` is idempotent.
 *
 * @see {@link MockSubscribable} for the full interface
 */
export function mockSubscribable<T>(initialValue: T): MockSubscribable<T> {
  let current: T = initialValue;
  const subscribers = new Set<(value: T) => void>();

  return {
    get(): T {
      return current;
    },

    subscribe(callback: (value: T) => void): () => void {
      subscribers.add(callback);
      let active = true;
      return () => {
        if (active) {
          active = false;
          subscribers.delete(callback);
        }
      };
    },

    emit(value: T): void {
      current = value;
      for (const cb of subscribers) {
        cb(value);
      }
    },

    getSubscriberCount(): number {
      return subscribers.size;
    },

    reset(): void {
      current = initialValue;
      subscribers.clear();
    },
  };
}
