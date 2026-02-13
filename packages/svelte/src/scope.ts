import { getContext, setContext } from 'svelte';
import type { Scope } from '@stateloom/core';

/**
 * Context key used to store the StateLoom scope in Svelte's component context.
 *
 * This symbol is used internally by {@link setScope} and {@link getScope}.
 * It is exported for advanced use cases such as testing or manual context
 * manipulation, but most consumers should use the helper functions instead.
 *
 * @example
 * ```typescript
 * import { SCOPE_KEY } from '@stateloom/svelte';
 *
 * // Advanced: manual context access (prefer setScope/getScope)
 * import { setContext } from 'svelte';
 * import { createScope } from '@stateloom/core';
 *
 * setContext(SCOPE_KEY, createScope());
 * ```
 */
export const SCOPE_KEY: unique symbol = Symbol('stateloom-scope');

/**
 * Provide a StateLoom scope to descendant Svelte components.
 *
 * Call this in a parent component's `<script>` block (Svelte 4) or
 * top-level module scope (Svelte 5) to make the scope available to
 * all descendants via {@link getScope}.
 *
 * During server-side rendering, each request should create its own scope
 * to prevent state leaking between concurrent requests.
 *
 * @param scope - The scope to provide to descendant components.
 *
 * @example
 * ```svelte
 * <script>
 *   import { createScope } from '@stateloom/core';
 *   import { setScope } from '@stateloom/svelte';
 *
 *   const scope = createScope();
 *   setScope(scope);
 * </script>
 *
 * <slot />
 * ```
 *
 * @remarks
 * - Must be called during component initialization (not in event handlers
 *   or async callbacks).
 * - Nesting `setScope` calls in child components overrides the scope for
 *   that subtree, similar to React's nested context providers.
 *
 * @see {@link getScope} to read the scope in a descendant component
 * @see {@link SCOPE_KEY} for the underlying context key
 */
export function setScope(scope: Scope): void {
  setContext(SCOPE_KEY, scope);
}

/**
 * Read the StateLoom scope from the nearest ancestor that called {@link setScope}.
 *
 * Returns `undefined` if no ancestor has provided a scope. This function
 * handles both Svelte 4 (which throws for missing context keys) and
 * Svelte 5 (which returns `undefined`) gracefully.
 *
 * @returns The current scope, or `undefined` if no scope is provided.
 *
 * @example
 * ```svelte
 * <script>
 *   import { getScope } from '@stateloom/svelte';
 *
 *   const scope = getScope();
 *   if (scope) {
 *     // Use scope for SSR-safe reads
 *   }
 * </script>
 * ```
 *
 * @remarks
 * - Must be called during component initialization.
 * - In Svelte 4, `getContext()` throws if the key was never set. This
 *   function catches that error and returns `undefined` instead.
 * - In Svelte 5, `getContext()` returns `undefined` for missing keys,
 *   so no error handling is needed.
 *
 * @see {@link setScope} to provide a scope in an ancestor component
 * @see {@link SCOPE_KEY} for the underlying context key
 */
export function getScope(): Scope | undefined {
  try {
    return getContext<Scope>(SCOPE_KEY);
  } catch {
    return undefined;
  }
}
