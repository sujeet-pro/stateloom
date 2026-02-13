import type { Signal as SignalInterface, SignalOptions } from './types.js';
import {
  type SourceNode,
  propagateChange,
  track,
  startBatch,
  endBatch,
  queueNotification,
} from './graph.js';

/** Signal implementation backed by a reactive source node. */
class SignalImpl<T> implements SignalInterface<T> {
  #value: T;
  readonly #equals: (a: T, b: T) => boolean;
  readonly #source: SourceNode;
  readonly #subscribers: Set<(value: T) => void>;
  #notificationQueued: boolean;

  constructor(initialValue: T, options?: SignalOptions<T>) {
    this.#value = initialValue;
    this.#equals = options?.equals ?? Object.is;
    this.#source = { firstSub: undefined, lastSub: undefined, version: 0 };
    this.#subscribers = new Set();
    this.#notificationQueued = false;
  }

  get(): T {
    track(this.#source);
    return this.#value;
  }

  set(value: T): void {
    if (this.#equals(this.#value, value)) return;

    this.#value = value;
    this.#source.version++;

    startBatch();
    propagateChange(this.#source);
    this.#scheduleNotify();
    endBatch();
  }

  update(fn: (current: T) => T): void {
    this.set(fn(this.#value));
  }

  subscribe(callback: (value: T) => void): () => void {
    this.#subscribers.add(callback);
    return () => {
      this.#subscribers.delete(callback);
    };
  }

  /** Queue subscriber notification, deduplicated during batches. */
  #scheduleNotify(): void {
    if (this.#subscribers.size === 0) return;
    if (this.#notificationQueued) return;
    this.#notificationQueued = true;

    queueNotification(() => {
      this.#notificationQueued = false;
      const value = this.#value;
      for (const cb of this.#subscribers) {
        cb(value);
      }
    });
  }

  /** @internal — expose source node for scope access. */
  get _source(): SourceNode {
    return this.#source;
  }
}

/**
 * Create a mutable reactive value container.
 *
 * Signals are the fundamental writable primitive in StateLoom. They hold a
 * value and notify dependents when that value changes. Equality is checked
 * with `Object.is` by default — identical values do not trigger notifications.
 *
 * @param initialValue - The initial value of the signal.
 * @param options - Optional configuration.
 * @param options.equals - Custom equality function. Defaults to `Object.is`.
 * @returns A writable signal with `get()`, `set()`, `update()`, and `subscribe()` methods.
 *
 * @example
 * ```typescript
 * import { signal } from '@stateloom/core';
 *
 * const count = signal(0);
 * count.get();              // 0
 * count.set(5);             // notifies dependents
 * count.update((n) => n + 1); // 6
 * ```
 *
 * @example Custom equality
 * ```typescript
 * import { signal } from '@stateloom/core';
 *
 * const user = signal(
 *   { name: 'Alice', age: 30 },
 *   { equals: (a, b) => a.name === b.name && a.age === b.age },
 * );
 * ```
 *
 * @remarks
 * - Each `set()` call wraps propagation in an internal batch. Dependent effects
 *   and subscriber notifications run **synchronously** at the end of `set()`.
 * - Calling `set()` inside an explicit `batch()` defers notifications until the
 *   outermost batch completes.
 * - When updating multiple related signals, use `batch()` to ensure effects see
 *   a consistent state (all signals updated) rather than intermediate states.
 * - Signals implement `Subscribable<T>` and work directly with framework adapters.
 * - Signal reads inside `computed()` or `effect()` are automatically tracked.
 * - `NaN` is considered equal to `NaN` by `Object.is` (no spurious notifications).
 *
 * @see {@link computed} for derived values
 * @see {@link effect} for side effects
 * @see {@link batch} for coalescing multiple writes
 */
export function signal<T>(initialValue: T, options?: SignalOptions<T>): SignalInterface<T> {
  return new SignalImpl(initialValue, options);
}
