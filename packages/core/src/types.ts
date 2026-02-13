/**
 * Universal contract for reactive values.
 *
 * Every signal, computed, store, and atom implements this interface.
 * Framework adapters bridge this single interface to framework-specific
 * reactivity — any `Subscribable<T>` can be consumed by any framework adapter.
 *
 * @typeParam T - The type of the value held by the reactive source.
 *
 * @example
 * ```typescript
 * import type { Subscribable } from '@stateloom/core';
 *
 * function logChanges<T>(source: Subscribable<T>): () => void {
 *   const unsub = source.subscribe((value) => {
 *     console.log('New value:', value);
 *   });
 *   return unsub;
 * }
 * ```
 *
 * @see {@link Signal} for writable reactive values
 * @see {@link ReadonlySignal} for read-only reactive values (computed)
 */
export type Subscribable<T> = {
  /**
   * Read the current value.
   *
   * When called inside a `computed()` or `effect()`, this read is
   * automatically tracked as a dependency.
   *
   * @returns The current value of the reactive source.
   */
  get(): T;

  /**
   * Subscribe to value changes. The callback is invoked each time
   * the value changes (after passing the equality check).
   *
   * @param callback - Function called with the new value on each change.
   * @returns An unsubscribe function. Call it to stop receiving notifications.
   */
  subscribe(callback: (value: T) => void): () => void;
};

/**
 * A read-only reactive value (e.g., computed).
 *
 * Extends `Subscribable<T>` without adding any write methods.
 * Returned by `computed()` to enforce that derived values cannot
 * be directly mutated.
 *
 * @typeParam T - The type of the derived value.
 *
 * @example
 * ```typescript
 * import { signal, computed } from '@stateloom/core';
 * import type { ReadonlySignal } from '@stateloom/core';
 *
 * const count = signal(0);
 * const doubled: ReadonlySignal<number> = computed(() => count.get() * 2);
 * doubled.get(); // 0
 * ```
 *
 * @see {@link Signal} for writable reactive values
 * @see {@link computed} to create a `ReadonlySignal`
 */
export type ReadonlySignal<T> = {
  /**
   * Read the current (possibly cached) value.
   *
   * For computed signals, this triggers recomputation only if
   * one or more dependencies have changed since the last read.
   *
   * @returns The current derived value.
   */
  get(): T;

  /**
   * Subscribe to value changes. Returns an unsubscribe function.
   *
   * @param callback - Function called with the new derived value on each change.
   * @returns An unsubscribe function.
   */
  subscribe(callback: (value: T) => void): () => void;
} & Subscribable<T>;

/**
 * A writable reactive value container.
 *
 * Signals hold a value and notify subscribers when it changes.
 * They form the foundation of the StateLoom reactive graph.
 *
 * @typeParam T - The type of the value held by the signal.
 *
 * @example
 * ```typescript
 * import { signal } from '@stateloom/core';
 * import type { Signal } from '@stateloom/core';
 *
 * const count: Signal<number> = signal(0);
 * count.get();              // 0
 * count.set(5);             // notifies dependents
 * count.update((n) => n + 1); // 6
 * ```
 *
 * @see {@link signal} to create a `Signal`
 * @see {@link ReadonlySignal} for the read-only variant
 */
export type Signal<T> = {
  /**
   * Set a new value. Notifies dependents if the value changed
   * according to the equality function (`Object.is` by default).
   *
   * @param value - The new value to set.
   *
   * @remarks
   * - Calling `set()` inside a `batch()` defers notifications until the batch completes.
   * - Signal reads inside the same batch see the new value immediately.
   */
  set(value: T): void;

  /**
   * Update the value using a function of the current value.
   * Equivalent to `signal.set(fn(signal.get()))`.
   *
   * @param fn - A function that receives the current value and returns the new value.
   */
  update(fn: (current: T) => T): void;
} & ReadonlySignal<T>;

/**
 * Options for creating a signal.
 *
 * @typeParam T - The type of the signal's value.
 *
 * @example
 * ```typescript
 * import { signal } from '@stateloom/core';
 *
 * const user = signal(
 *   { name: 'Alice', age: 30 },
 *   { equals: (a, b) => a.name === b.name && a.age === b.age },
 * );
 * ```
 */
export type SignalOptions<T> = {
  /**
   * Custom equality function used to determine whether a new value
   * is different from the current value. If this returns `true`,
   * the set is skipped and no notifications fire.
   *
   * Defaults to `Object.is`.
   *
   * @param a - The current value.
   * @param b - The candidate new value.
   * @returns `true` if the values should be considered equal.
   */
  readonly equals?: (a: T, b: T) => boolean;
};

/**
 * SSR isolation scope.
 *
 * Scopes provide isolated state universes for server-side rendering.
 * Each request gets its own scope so that signal state from different
 * requests never leaks between them.
 *
 * @example
 * ```typescript
 * import { createScope, runInScope, signal } from '@stateloom/core';
 *
 * const scope = createScope();
 * const count = signal(0);
 *
 * runInScope(scope, () => {
 *   scope.set(count, 10);
 *   scope.get(count); // 10
 * });
 *
 * count.get(); // 0 — global state unchanged
 * ```
 *
 * @see {@link createScope} to create a new scope
 * @see {@link runInScope} to execute code within a scope
 */
export type Scope = {
  /**
   * Create a child scope inheriting parent values.
   *
   * The child scope sees all parent values but can override them
   * independently. Changes in the child do not affect the parent.
   *
   * @returns A new child scope.
   */
  fork(): Scope;

  /**
   * Read a subscribable's value within this scope.
   *
   * If the value has been set in this scope, returns the scoped value.
   * Otherwise, falls back to the parent scope, then to the subscribable's
   * global value.
   *
   * @typeParam T - The type of the subscribable's value.
   * @param subscribable - The reactive source to read.
   * @returns The value within this scope.
   */
  get<T>(subscribable: Subscribable<T>): T;

  /**
   * Set a signal's value within this scope.
   *
   * This only affects reads within this scope and its children.
   * The signal's global value is not modified.
   *
   * @typeParam T - The type of the signal's value.
   * @param signal - The signal to write.
   * @param value - The value to set within this scope.
   */
  set<T>(signal: Signal<T>, value: T): void;

  /**
   * Serialize all scoped state for client transfer.
   *
   * Returns a plain object mapping serialization keys to values.
   * Use this to transfer server-rendered state to the client for hydration.
   *
   * @returns A record of serialized scope state.
   */
  serialize(): Record<string, unknown>;
};
