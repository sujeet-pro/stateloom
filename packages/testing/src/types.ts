import type { Scope, Subscribable, Signal } from '@stateloom/core';

/**
 * Isolated test scope wrapping a core `Scope`.
 *
 * Provides a convenience API for test setup and teardown.
 * Each `TestScope` owns a core `Scope` that can be reset
 * between tests to prevent state leakage.
 *
 * @example
 * ```typescript
 * import { createTestScope } from '@stateloom/testing';
 * import { signal } from '@stateloom/core';
 *
 * const testScope = createTestScope();
 * const count = signal(0);
 *
 * testScope.set(count, 42);
 * testScope.get(count); // 42
 *
 * testScope.reset(); // fresh scope — previous state gone
 * ```
 *
 * @see {@link createTestScope} to create a `TestScope`
 */
export type TestScope = {
  /** The underlying core scope. */
  readonly scope: Scope;

  /**
   * Read a subscribable's value within this scope.
   *
   * @typeParam T - The value type.
   * @param subscribable - The reactive source to read.
   * @returns The scoped value.
   */
  get<T>(subscribable: Subscribable<T>): T;

  /**
   * Set a signal's value within this scope.
   *
   * @typeParam T - The value type.
   * @param sig - The signal to write.
   * @param value - The value to set.
   */
  set<T>(sig: Signal<T>, value: T): void;

  /**
   * Create a child `TestScope` inheriting this scope's values.
   *
   * @returns A new child `TestScope`.
   */
  fork(): TestScope;

  /**
   * Execute a function with this scope as the active scope.
   *
   * @typeParam T - The return type.
   * @param fn - The function to execute.
   * @returns The return value of `fn`.
   */
  run<T>(fn: () => T): T;

  /**
   * Replace the internal scope with a fresh one.
   *
   * All previously scoped values are discarded.
   */
  reset(): void;

  /**
   * Serialize this scope's state for assertions.
   *
   * @returns A record of serialized scope state.
   */
  serialize(): Record<string, unknown>;
};

/**
 * Manually-controlled mock implementing the `Subscribable<T>` contract.
 *
 * Unlike real signals, `MockSubscribable` does not participate in the
 * reactive dependency graph. Values are set explicitly via `emit()`,
 * making it ideal for testing subscribers in isolation.
 *
 * @typeParam T - The value type.
 *
 * @example
 * ```typescript
 * import { mockSubscribable } from '@stateloom/testing';
 *
 * const mock = mockSubscribable(0);
 * const values: number[] = [];
 * mock.subscribe((v) => values.push(v));
 *
 * mock.emit(1);
 * mock.emit(2);
 * // values === [1, 2]
 * ```
 *
 * @see {@link mockSubscribable} to create a `MockSubscribable`
 */
export type MockSubscribable<T> = {
  /**
   * Read the current value.
   *
   * @returns The current value.
   */
  get(): T;

  /**
   * Subscribe to value changes.
   *
   * @param callback - Function called with the new value on each emission.
   * @returns An unsubscribe function.
   */
  subscribe(callback: (value: T) => void): () => void;

  /**
   * Set the value and notify all subscribers synchronously.
   *
   * @param value - The new value to emit.
   */
  emit(value: T): void;

  /**
   * Return the number of active subscribers.
   *
   * @returns The subscriber count.
   */
  getSubscriberCount(): number;

  /**
   * Restore the initial value and clear all subscribers.
   */
  reset(): void;
};

/**
 * Store-style listener callback.
 *
 * @typeParam T - The state type.
 */
export type MockStoreListener<T> = (state: T, prevState: T) => void;

/**
 * Mock store API structurally compatible with `StoreApi<T>` from `@stateloom/store`.
 *
 * Uses structural typing — does NOT import or extend `StoreApi<T>`.
 * At call sites, `MockStoreApi<T>` is assignable to `StoreApi<T>` because
 * it declares the same method signatures.
 *
 * @typeParam T - The store state type (must be an object).
 *
 * @example
 * ```typescript
 * import { mockStore } from '@stateloom/testing';
 *
 * const store = mockStore({ count: 0, name: 'test' });
 * store.setState({ count: 1 });
 * store.getState(); // { count: 1, name: 'test' }
 * store.getStateHistory(); // [{ count: 0, name: 'test' }, { count: 1, name: 'test' }]
 * ```
 *
 * @see {@link mockStore} to create a `MockStoreApi`
 */
export type MockStoreApi<T extends Record<string, unknown>> = {
  /**
   * Read the current state (Subscribable-compatible).
   *
   * @returns The current state.
   */
  get(): T;

  /**
   * Read the current state (StoreApi-compatible alias).
   *
   * @returns The current state.
   */
  getState(): T;

  /**
   * Update state by shallow-merging a partial or applying an updater function.
   *
   * After `destroy()`, this becomes a no-op.
   *
   * @param partial - Partial state object or updater function.
   */
  setState(partial: Partial<T> | ((state: T) => Partial<T>)): void;

  /**
   * Subscribe to state changes.
   *
   * @param listener - Called with `(newState, prevState)` on each change.
   * @returns An unsubscribe function.
   */
  subscribe(listener: MockStoreListener<T>): () => void;

  /**
   * Read the initial state snapshot (frozen).
   *
   * @returns The initial state, frozen with `Object.freeze`.
   */
  getInitialState(): T;

  /**
   * Destroy the store, making `setState` a no-op.
   */
  destroy(): void;

  /**
   * Return the full history of state snapshots for assertions.
   *
   * @returns An array of all state snapshots, oldest first.
   */
  getStateHistory(): readonly T[];

  /**
   * Restore initial state, clear subscribers and history, un-destroy.
   */
  reset(): void;
};

/**
 * Array of collected values with an `unsubscribe` method.
 *
 * Extends a standard array so values can be accessed by index,
 * iterated, or checked with `length`. Call `unsubscribe()` to
 * stop collecting.
 *
 * @typeParam T - The value type.
 *
 * @see {@link collectValues} to create a `CollectedValues`
 */
export type CollectedValues<T> = {
  /** Stop collecting values. */
  readonly unsubscribe: () => void;
} & T[];

/**
 * Options for `collectValues`.
 */
export type CollectOptions = {
  /**
   * If `true`, read the subscribable's current value via `get()`
   * and include it as the first element before subscribing.
   *
   * @default false
   */
  readonly includeInitial?: boolean;
};

/**
 * Options for `flushEffects`.
 */
export type FlushOptions = {
  /**
   * Number of microtask rounds to flush.
   *
   * Each round creates a new microtask that allows pending
   * microtask-scheduled effects to execute.
   *
   * @default 1
   */
  readonly rounds?: number;
};

/**
 * Options for `waitForUpdate`.
 */
export type WaitForUpdateOptions = {
  /**
   * Maximum time in milliseconds to wait for an emission.
   * Rejects with an error if exceeded.
   *
   * @default 5000
   */
  readonly timeout?: number;
};
