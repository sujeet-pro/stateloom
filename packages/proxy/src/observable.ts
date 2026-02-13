import { signal, batch } from '@stateloom/core';
import type { Signal } from '@stateloom/core';
import { type ProxyState, OBSERVABLE_MARKER, RAW_TARGET } from './types.js';
import { isRef } from './ref.js';

// =========================================================================
// Internal state maps
// =========================================================================

/** Map from raw target object to its ProxyState. */
const stateMap = new WeakMap<object, ProxyState>();

/** Map from raw target object to its proxy wrapper. */
const proxyMap = new WeakMap<object, object>();

// =========================================================================
// Helpers
// =========================================================================

/**
 * Check whether a value can be deeply proxied.
 *
 * Only plain objects, arrays, and null-prototype objects are proxied.
 * Built-in objects (Date, Map, Set, etc.) and class instances are excluded.
 *
 * @internal
 */
export function canProxy(value: unknown): value is object {
  if (value === null || typeof value !== 'object') return false;
  if (isRef(value)) return false;
  // SAFETY: Object.getPrototypeOf returns object | null for any object input
  const proto = Object.getPrototypeOf(value) as object | null;
  return proto === Object.prototype || proto === Array.prototype || proto === null;
}

/**
 * Check whether a value is an observable proxy.
 *
 * @param value - The value to check.
 * @returns `true` if the value was created by `observable()`.
 *
 * @internal
 */
export function isObservable(value: unknown): boolean {
  if (value === null || typeof value !== 'object') return false;
  // SAFETY: We've confirmed value is a non-null object; indexing by symbol is safe
  return (value as Record<string | symbol, unknown>)[OBSERVABLE_MARKER] === true;
}

/**
 * Get the raw target object from a proxy, or return the object if not a proxy.
 *
 * @internal
 */
export function getRawTarget<T extends object>(proxyOrTarget: T): T {
  if (isObservable(proxyOrTarget)) {
    // SAFETY: isObservable confirmed this is an observable proxy, which stores
    // the raw target under the RAW_TARGET symbol. The return type matches T
    // because the proxy wraps the original T object.
    return (proxyOrTarget as Record<string | symbol, unknown>)[RAW_TARGET] as T;
  }
  return proxyOrTarget;
}

/**
 * Get the ProxyState for an observable proxy or raw target.
 *
 * @internal
 */
export function getProxyState(proxyOrTarget: object): ProxyState {
  const raw = getRawTarget(proxyOrTarget);
  const state = stateMap.get(raw);
  if (!state) {
    throw new Error('Object is not an observable');
  }
  return state;
}

/**
 * Get or create the proxy for a raw target object.
 *
 * @internal
 */
function getOrCreateProxy<T extends object>(target: T): T {
  const existing = proxyMap.get(target);
  // SAFETY: proxyMap stores the proxy created by createProxy(target), which returns T
  if (existing) return existing as T;
  return createProxy(target);
}

/**
 * Get or create a property signal for tracking.
 *
 * @internal
 */
function getOrCreatePropSignal(state: ProxyState, prop: PropertyKey): Signal<unknown> {
  let sig = state.propSignals.get(prop);
  if (sig === undefined) {
    sig = signal(state.target[prop]);
    state.propSignals.set(prop, sig);
  }
  return sig;
}

/** Notify all listeners on a state (called after mutation). */
function notifyListeners(state: ProxyState): void {
  for (const listener of state.listeners) {
    listener();
  }
}

/**
 * Set up child-to-parent change propagation.
 *
 * When the child mutates, the parent's version is incremented
 * and its listeners are notified.
 *
 * @internal
 */
function setupChildNotification(
  parentState: ProxyState,
  prop: PropertyKey,
  childTarget: object,
): void {
  // Already set up for this property
  if (parentState.childUnsubs.has(prop)) return;

  const childState = stateMap.get(childTarget);
  if (!childState) return;

  const listener = (): void => {
    parentState.version++;
    notifyListeners(parentState);
  };

  childState.listeners.add(listener);
  parentState.childUnsubs.set(prop, () => {
    childState.listeners.delete(listener);
  });
}

/** Clean up child notification for a property. */
function cleanupChildNotification(state: ProxyState, prop: PropertyKey): void {
  const unsub = state.childUnsubs.get(prop);
  if (unsub) {
    unsub();
    state.childUnsubs.delete(prop);
  }
}

// =========================================================================
// Proxy handler
// =========================================================================

const handler: ProxyHandler<Record<PropertyKey, unknown>> = {
  get(target, prop, receiver) {
    // Special symbol access
    if (prop === OBSERVABLE_MARKER) return true;
    if (prop === RAW_TARGET) return target;

    // Don't track symbol properties
    if (typeof prop === 'symbol') {
      return Reflect.get(target, prop, receiver);
    }

    const state = stateMap.get(target);
    if (!state) return Reflect.get(target, prop, receiver);

    const value = Reflect.get(target, prop, receiver);

    // Track property access via signal
    const sig = getOrCreatePropSignal(state, prop);
    sig.get();

    // Lazily proxy nested objects
    if (canProxy(value)) {
      const childProxy = getOrCreateProxy(value);
      setupChildNotification(state, prop, value);
      return childProxy;
    }

    return value;
  },

  set(target, prop, newValue) {
    if (typeof prop === 'symbol') {
      target[prop] = newValue;
      return true;
    }

    const state = stateMap.get(target);
    if (!state) return Reflect.set(target, prop, newValue);
    const oldValue = target[prop];

    // For arrays, capture length before mutation — setting a numeric index
    // beyond current length auto-extends the array, which makes the
    // subsequent explicit length set (e.g., from Array.prototype.push) a no-op.
    const isArray = Array.isArray(target);
    const prevLength = isArray ? target.length : 0;

    target[prop] = newValue;

    if (!Object.is(oldValue, newValue)) {
      // Clean up old child notification if value changed
      cleanupChildNotification(state, prop);

      state.version++;

      batch(() => {
        // Update property signal if it exists
        const sig = state.propSignals.get(prop);
        if (sig) {
          sig.set(newValue);
        }

        // If this is an array and setting an index caused length to change,
        // also update the length signal
        if (isArray && prop !== 'length' && target.length !== prevLength) {
          const lengthSig = state.propSignals.get('length');
          if (lengthSig) {
            lengthSig.set(target.length);
          }
        }
      });

      notifyListeners(state);
    }

    return true;
  },

  deleteProperty(target, prop) {
    const had = Object.prototype.hasOwnProperty.call(target, prop);
    const deleted = Reflect.deleteProperty(target, prop);

    if (deleted && had && typeof prop !== 'symbol') {
      const state = stateMap.get(target);
      if (state) {
        cleanupChildNotification(state, prop);
        state.version++;

        const sig = state.propSignals.get(prop);
        if (sig) {
          batch(() => {
            sig.set(undefined);
          });
        }

        notifyListeners(state);
      }
    }

    return deleted;
  },

  has(target, prop) {
    return Reflect.has(target, prop);
  },

  ownKeys(target) {
    return Reflect.ownKeys(target);
  },

  getOwnPropertyDescriptor(target, prop) {
    return Reflect.getOwnPropertyDescriptor(target, prop);
  },

  getPrototypeOf(target) {
    return Reflect.getPrototypeOf(target);
  },
};

// =========================================================================
// createProxy (internal)
// =========================================================================

/** Create a new proxy for a raw target object. */
function createProxy<T extends object>(target: T): T {
  const state: ProxyState = {
    // SAFETY: T extends object, so it is assignable to Record<PropertyKey, unknown>
    // for property access in the proxy handler
    target: target as Record<PropertyKey, unknown>,
    propSignals: new Map(),
    version: 0,
    listeners: new Set(),
    childUnsubs: new Map(),
    cachedSnapshot: undefined,
    snapshotVersion: -1,
  };

  stateMap.set(target, state);
  // SAFETY: Same widening as above — the handler expects Record<PropertyKey, unknown>
  const proxy = new Proxy(target as Record<PropertyKey, unknown>, handler);
  proxyMap.set(target, proxy);

  // SAFETY: The Proxy wraps the original T and preserves its shape via
  // transparent get/set forwarding; the return type matches the input type.
  return proxy as T;
}

// =========================================================================
// Public API
// =========================================================================

/**
 * Create a deeply-proxied mutable state object.
 *
 * Returns a `Proxy` that intercepts property access and mutation. Reads are
 * tracked by the core signal system (auto-tracked inside `observe()`,
 * `effect()`, and `computed()`). Writes trigger reactive notifications
 * so that dependents re-execute.
 *
 * @typeParam T - The shape of the state object.
 * @param initialObj - A plain object or array to make observable.
 * @returns A proxied version of `initialObj` with the same type.
 *
 * @example Basic usage
 * ```typescript
 * import { observable } from '@stateloom/proxy';
 *
 * const state = observable({
 *   count: 0,
 *   user: { name: 'Alice', age: 30 },
 *   todos: [] as Array<{ text: string; done: boolean }>,
 * });
 *
 * // Direct mutations — all tracked
 * state.count++;
 * state.user.name = 'Bob';
 * state.todos.push({ text: 'Learn', done: false });
 * ```
 *
 * @example Array operations
 * ```typescript
 * import { observable } from '@stateloom/proxy';
 *
 * const state = observable({ items: [1, 2, 3] });
 * state.items.push(4);
 * state.items.splice(1, 1);
 * state.items[0] = 10;
 * ```
 *
 * @remarks
 * - Nested objects and arrays are **lazily** proxied on first access.
 * - Only plain objects (`Object.prototype`), arrays, and null-prototype objects
 *   are proxied. Built-in types (Date, Map, Set, etc.) are stored as-is.
 * - Use `ref()` to opt specific values out of proxying.
 * - Calling `observable()` on an already-observable object returns it unchanged.
 * - Mutations trigger notifications through the core signal system, integrating
 *   with `effect()`, `computed()`, and `batch()`.
 *
 * @see {@link snapshot} for immutable snapshots
 * @see {@link observe} for auto-tracking side effects
 * @see {@link ref} to exclude values from proxying
 */
export function observable<T extends object>(initialObj: T): T {
  // Already an observable proxy — return as-is
  if (isObservable(initialObj)) return initialObj;

  // Already have a proxy for this target — return it
  // SAFETY: proxyMap.has confirmed the key exists; the stored proxy was created
  // from this same T object, so it preserves the same shape.
  if (proxyMap.has(initialObj)) return proxyMap.get(initialObj) as T;

  if (!canProxy(initialObj)) {
    throw new Error(
      'observable() requires a plain object or array. ' +
        'Built-in types (Date, Map, Set, etc.) and class instances are not supported.',
    );
  }

  return createProxy(initialObj);
}

/**
 * Subscribe to any mutation on an observable proxy (including nested changes).
 *
 * The callback fires whenever any property at any depth is written or
 * deleted. This is the low-level notification mechanism used by framework
 * adapters (e.g., `useSnapshot` in `@stateloom/react`).
 *
 * @param proxy - An observable proxy created by `observable()`.
 * @param callback - Function called on each mutation. Receives no arguments.
 * @returns An unsubscribe function.
 *
 * @example
 * ```typescript
 * import { observable, subscribe } from '@stateloom/proxy';
 *
 * const state = observable({ count: 0, user: { name: 'Alice' } });
 *
 * const unsub = subscribe(state, () => {
 *   console.log('State changed!');
 * });
 *
 * state.count = 1;       // "State changed!"
 * state.user.name = 'Bob'; // "State changed!" (nested change propagates)
 *
 * unsub(); // stop listening
 * ```
 *
 * @remarks
 * - The callback fires synchronously after each mutation.
 * - Nested mutations propagate up to parent listeners.
 *
 * @see {@link observable} to create observable state
 * @see {@link observe} for auto-tracking side effects
 */
export function subscribe(proxy: object, callback: () => void): () => void {
  const state = getProxyState(proxy);
  state.listeners.add(callback);
  return () => {
    state.listeners.delete(callback);
  };
}
