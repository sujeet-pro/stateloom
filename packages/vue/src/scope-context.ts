import { provide, inject, defineComponent, type InjectionKey, type PropType } from 'vue';
import type { Scope } from '@stateloom/core';

/**
 * Vue injection key for the StateLoom scope.
 *
 * @internal
 */
// SAFETY: Vue's InjectionKey<T> is a branded Symbol type; the assertion bridges
// the plain Symbol to the branded type for type-safe provide/inject.
export const SCOPE_KEY: InjectionKey<Scope> = Symbol('stateloom-scope') as InjectionKey<Scope>;

/**
 * Provide a StateLoom scope to all descendant components.
 *
 * Call this inside a component's `setup()` function. All child components
 * can then retrieve the scope with `useScope()`.
 *
 * @param scope - The scope to provide.
 *
 * @example
 * ```typescript
 * import { createScope } from '@stateloom/core';
 * import { provideScope } from '@stateloom/vue';
 *
 * // In a parent component's setup()
 * const scope = createScope();
 * provideScope(scope);
 * ```
 *
 * @remarks
 * - Must be called inside a Vue `setup()` function.
 * - Scopes do not update reactively — if you need a different scope,
 *   re-create the component subtree (e.g., with `:key`).
 *
 * @see {@link useScope} to retrieve the provided scope
 * @see {@link ScopeProvider} for a component-based alternative
 */
export function provideScope(scope: Scope): void {
  provide(SCOPE_KEY, scope);
}

/**
 * Retrieve the nearest StateLoom scope from the component hierarchy.
 *
 * Returns `undefined` if no scope has been provided by a parent component
 * (via `provideScope()`, `ScopeProvider`, or the `stateloomPlugin`).
 *
 * @returns The nearest scope, or `undefined` if none was provided.
 *
 * @example
 * ```typescript
 * import { useScope } from '@stateloom/vue';
 *
 * // In a child component's setup()
 * const scope = useScope();
 * if (scope) {
 *   const value = scope.get(someSignal);
 * }
 * ```
 *
 * @see {@link provideScope} to provide a scope
 * @see {@link ScopeProvider} for a component-based alternative
 */
export function useScope(): Scope | undefined {
  return inject(SCOPE_KEY, undefined);
}

/**
 * Renderless component that provides a StateLoom scope to its children.
 *
 * An alternative to calling `provideScope()` directly in `setup()`.
 * Useful in templates where you want to scope a subtree declaratively.
 *
 * @example
 * ```vue
 * <template>
 *   <ScopeProvider :scope="myScope">
 *     <ChildComponent />
 *   </ScopeProvider>
 * </template>
 *
 * <script setup>
 * import { createScope } from '@stateloom/core';
 * import { ScopeProvider } from '@stateloom/vue';
 *
 * const myScope = createScope();
 * </script>
 * ```
 *
 * @remarks
 * - Renders only its default slot children (no wrapper element).
 * - The scope is provided once during `setup()` and does not update reactively.
 *
 * @see {@link provideScope} for the composable alternative
 * @see {@link useScope} to retrieve the scope in child components
 */
export const ScopeProvider = defineComponent({
  name: 'ScopeProvider',
  props: {
    scope: {
      type: Object as PropType<Scope>,
      required: true,
    },
  },
  setup(props, { slots }) {
    provideScope(props.scope);
    return () => slots['default']?.();
  },
});
