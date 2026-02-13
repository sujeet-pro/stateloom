import { type Ref, REF_MARKER } from './types.js';

/**
 * Wrap a value to exclude it from proxying.
 *
 * Use `ref()` for values that should not be recursively proxied when stored
 * inside an observable — DOM elements, class instances, Web Workers, or any
 * object that does not work well with `Proxy`.
 *
 * @typeParam T - The type of the value to wrap.
 * @param value - The value to exclude from proxying.
 * @returns A `{ current: T }` wrapper with an internal ref marker.
 *
 * @example
 * ```typescript
 * import { observable, ref } from '@stateloom/proxy';
 *
 * const state = observable({
 *   canvas: ref(document.createElement('canvas')),
 *   data: { count: 0 },
 * });
 *
 * state.canvas.current; // the raw canvas element (not proxied)
 * state.data.count;     // proxied and tracked
 * ```
 *
 * @remarks
 * - Ref-wrapped values are stored as-is inside the observable target.
 * - Accessing a ref property returns the `Ref<T>` wrapper, not the inner value.
 * - Changes to `ref.current` are **not** tracked. To trigger notifications,
 *   reassign the entire ref: `state.canvas = ref(newCanvas)`.
 *
 * @see {@link observable} for creating proxy-tracked state
 */
export function ref<T>(value: T): Ref<T> {
  return { current: value, [REF_MARKER]: true as const };
}

/**
 * Check whether a value is a ref-wrapped object.
 *
 * @internal
 */
export function isRef(value: unknown): value is Ref<unknown> {
  return value !== null && typeof value === 'object' && REF_MARKER in value;
}
