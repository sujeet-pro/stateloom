import type { ReadonlySignal, SignalOptions } from './types.js';
import {
  type SourceNode,
  type ConsumerNode,
  CLEAN,
  DIRTY,
  MAYBE_DIRTY,
  startTracking,
  endTracking,
  track,
  propagateChange,
  propagateMaybeDirty,
  checkSourcesChanged,
  startBatch,
  endBatch,
  queueNotification,
} from './graph.js';

/**
 * Computed implementation that acts as both a source and a consumer
 * in the dependency graph. As a consumer, it tracks dependencies
 * read during its derivation function. As a source, downstream
 * computed and effect nodes can depend on it.
 */
class ComputedImpl<T> implements ReadonlySignal<T> {
  readonly #fn: () => T;
  readonly #equals: (a: T, b: T) => boolean;
  readonly #subscribers: Set<(value: T) => void>;

  #value: T | undefined;
  #hasValue: boolean;

  /** Source node — allows downstream nodes to depend on this computed. */
  readonly #source: SourceNode & { refresh: () => void };
  /** Consumer node — tracks upstream dependencies of the derivation function. */
  readonly #consumer: ConsumerNode;

  constructor(fn: () => T, options?: SignalOptions<T>) {
    this.#fn = fn;
    this.#equals = options?.equals ?? Object.is;
    this.#subscribers = new Set();
    this.#value = undefined;
    this.#hasValue = false;

    this.#source = {
      firstSub: undefined,
      lastSub: undefined,
      version: 0,
      refresh: () => {
        this.#refresh();
      },
    };

    this.#consumer = {
      firstDep: undefined,
      lastDep: undefined,
      flags: DIRTY, // dirty on creation so first get() computes
      notify: () => {
        // This computed became dirty. Propagate MAYBE_DIRTY downstream.
        propagateMaybeDirty(this.#source);
      },
    };
  }

  get(): T {
    track(this.#source);
    this.#refresh();
    // SAFETY: #hasValue is set to true after the first successful computation,
    // and #refresh() above ensures recomputation when stale. After refresh,
    // #value is guaranteed to hold a T (not undefined).
    return this.#value as T;
  }

  subscribe(callback: (value: T) => void): () => void {
    this.#subscribers.add(callback);
    return () => {
      this.#subscribers.delete(callback);
    };
  }

  /**
   * Refresh the computed value if stale. Handles three states:
   * - CLEAN: no-op, value is up-to-date
   * - MAYBE_DIRTY: check if sources actually changed, recompute only if they did
   * - DIRTY: always recompute
   */
  #refresh(): void {
    const flags = this.#consumer.flags;

    if ((flags & (DIRTY | MAYBE_DIRTY)) === 0) {
      // CLEAN — nothing to do
      return;
    }

    if (flags & MAYBE_DIRTY) {
      // Check if sources actually changed
      if (!checkSourcesChanged(this.#consumer)) {
        this.#consumer.flags = CLEAN;
        return;
      }
    }

    // Recompute
    startTracking(this.#consumer);

    let newValue: T;
    try {
      newValue = this.#fn();
    } catch (err) {
      endTracking(this.#consumer);
      // Leave as DIRTY so the next get() retries the computation
      this.#consumer.flags = DIRTY;
      throw err;
    }
    endTracking(this.#consumer);

    // SAFETY: When #hasValue is true, #value is guaranteed to be T (set in a
    // prior computation). The !#hasValue branch short-circuits before the cast.
    const hasChanged = !this.#hasValue || !this.#equals(this.#value as T, newValue);
    if (hasChanged) {
      this.#value = newValue;
      this.#hasValue = true;
      this.#source.version++;

      // Propagate change to subscribers of this computed
      startBatch();
      propagateChange(this.#source);
      this.#notifySubscribers(newValue);
      endBatch();
    }
  }

  /** Notify external subscribers via the notification queue. */
  #notifySubscribers(value: T): void {
    if (this.#subscribers.size === 0) return;
    const subs = this.#subscribers;
    queueNotification(() => {
      for (const cb of subs) {
        cb(value);
      }
    });
  }
}

/**
 * Create a lazy, memoized derived value.
 *
 * The function `fn` is auto-tracked — any signal or computed read during
 * execution becomes a dependency. The computed value is only recomputed
 * when one of its dependencies changes and the value is read.
 *
 * @param fn - The derivation function. Called lazily when the computed is read
 *   and at least one dependency has changed. Must be synchronous and pure
 *   (no side effects).
 * @param options - Optional configuration.
 * @param options.equals - Custom equality function. Defaults to `Object.is`.
 *   If the recomputed value is equal to the cached value, downstream
 *   dependents are not notified.
 * @returns A read-only signal whose value is derived from `fn`.
 *
 * @example Basic usage
 * ```typescript
 * import { signal, computed } from '@stateloom/core';
 *
 * const count = signal(0);
 * const doubled = computed(() => count.get() * 2);
 *
 * doubled.get();  // 0
 * count.set(5);
 * doubled.get();  // 10 — recomputed because count changed
 * doubled.get();  // 10 — cached, fn does not re-execute
 * ```
 *
 * @example Chained computeds
 * ```typescript
 * import { signal, computed } from '@stateloom/core';
 *
 * const firstName = signal('Alice');
 * const lastName = signal('Smith');
 * const fullName = computed(() => `${firstName.get()} ${lastName.get()}`);
 * const greeting = computed(() => `Hello, ${fullName.get()}!`);
 *
 * greeting.get(); // "Hello, Alice Smith!"
 * ```
 *
 * @example Custom equality
 * ```typescript
 * import { signal, computed } from '@stateloom/core';
 *
 * const items = signal([1, 2, 3]);
 * const count = computed(() => items.get().length, {
 *   equals: (a, b) => a === b,
 * });
 * ```
 *
 * @remarks
 * - **Lazy**: The derivation function only executes when `.get()` is called
 *   and the value is stale.
 * - **Memoized**: If dependencies haven't changed, returns the cached value.
 * - **Glitch-free**: In diamond dependency graphs, computed always sees
 *   consistent state — no intermediate values are exposed.
 * - Computed values are read-only — there is no `.set()` method.
 * - Errors thrown in `fn` propagate to the caller of `.get()`.
 *
 * @see {@link signal} for writable reactive values
 * @see {@link effect} for side effects that react to changes
 */
export function computed<T>(fn: () => T, options?: SignalOptions<T>): ReadonlySignal<T> {
  return new ComputedImpl(fn, options);
}
