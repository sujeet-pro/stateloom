import type { InspectCallback, InspectEvent } from './types.js';

/** Global registry of inspect callbacks. */
const inspectors = new Set<InspectCallback>();

/**
 * Register a global inspector callback for custom devtools.
 *
 * The callback receives events from all stores that use the `devtools()`
 * middleware. Use `event.storeName` to filter by store.
 *
 * @param callback - A function invoked on each inspect event.
 * @returns An unsubscribe function that removes the callback.
 *
 * @example
 * ```typescript
 * import { inspect } from '@stateloom/devtools';
 *
 * const unsub = inspect((event) => {
 *   console.log(`[${event.storeName}] ${event.type}`, event.state);
 * });
 *
 * // Later: stop inspecting
 * unsub();
 * ```
 *
 * @example Filter by store name
 * ```typescript
 * inspect((event) => {
 *   if (event.storeName !== 'CounterStore') return;
 *   console.log(event.action, event.state);
 * });
 * ```
 *
 * @remarks
 * - Callbacks are invoked synchronously in registration order.
 * - The registry is global (module-level singleton). All stores using
 *   `devtools()` middleware emit to the same set of callbacks.
 * - Calling the returned function a second time is a safe no-op.
 */
export function inspect(callback: InspectCallback): () => void {
  inspectors.add(callback);
  return () => {
    inspectors.delete(callback);
  };
}

/**
 * Broadcast an event to all registered inspectors.
 *
 * No-op when the registry is empty (hot path optimization).
 *
 * @param event - The inspect event to broadcast.
 */
export function emitInspectEvent(event: InspectEvent): void {
  if (inspectors.size === 0) return;
  for (const cb of inspectors) {
    try {
      cb(event);
    } catch {
      // Inspector callback errors must never block other inspectors or the store.
    }
  }
}

/**
 * Clear all registered inspectors.
 *
 * Intended for testing only.
 */
export function clearInspectors(): void {
  inspectors.clear();
}
