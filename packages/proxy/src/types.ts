import type { Signal } from '@stateloom/core';

// ---- Internal symbols ----

/**
 * Symbol marking an object as a ref-wrapped value excluded from proxying.
 *
 * @internal
 */
export const REF_MARKER: unique symbol = Symbol('stateloom.ref');

/**
 * Symbol for identifying observable proxies.
 *
 * Accessing this symbol on a proxy returns `true`.
 *
 * @internal
 */
export const OBSERVABLE_MARKER: unique symbol = Symbol('stateloom.observable');

/**
 * Symbol for accessing the raw target from an observable proxy.
 *
 * @internal
 */
export const RAW_TARGET: unique symbol = Symbol('stateloom.raw');

// ---- Public types ----

/**
 * A ref-wrapped value excluded from proxying.
 *
 * When stored inside an observable, the inner value is **not** recursively
 * proxied. Use `ref()` to wrap DOM elements, class instances, or any value
 * that should not participate in reactive tracking.
 *
 * @typeParam T - The type of the wrapped value.
 *
 * @see {@link ref} to create a `Ref<T>`
 */
export type Ref<T> = {
  /** The wrapped value, excluded from proxying. */
  current: T;
  /** @internal Marker symbol identifying this as a ref. */
  readonly [REF_MARKER]: true;
};

/**
 * Deep readonly type for proxy snapshots.
 *
 * Recursively applies `readonly` to all properties. Functions are
 * left unchanged since they are not proxied or frozen.
 *
 * @typeParam T - The source type to make deeply readonly.
 */
export type Snapshot<T> = T extends (...args: readonly unknown[]) => unknown
  ? T
  : T extends object
    ? { readonly [K in keyof T]: Snapshot<T[K]> }
    : T;

// ---- Internal types ----

/**
 * Per-object internal state for observable proxies.
 *
 * @internal
 */
export type ProxyState = {
  /** The raw target object being proxied. */
  readonly target: Record<PropertyKey, unknown>;
  /** Per-property signals for fine-grained reactive tracking. */
  readonly propSignals: Map<PropertyKey, Signal<unknown>>;
  /** Monotonically increasing version, incremented on any local mutation. */
  version: number;
  /** Callbacks invoked when this object or any descendant mutates. */
  readonly listeners: Set<() => void>;
  /** Unsubscribe functions for child-to-parent notification, keyed by property. */
  readonly childUnsubs: Map<PropertyKey, () => void>;
  /** Cached snapshot from last `snapshot()` call. */
  cachedSnapshot: object | undefined;
  /** Version when `cachedSnapshot` was last created. */
  snapshotVersion: number;
};
