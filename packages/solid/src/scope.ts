import { createContext, useContext } from 'solid-js';
import type { JSX } from 'solid-js';
import type { Scope } from '@stateloom/core';
import type { ScopeProviderProps } from './types.js';

/**
 * Solid context for StateLoom SSR scope isolation.
 *
 * Use {@link ScopeProvider} to provide a scope to descendant components
 * and {@link useScope} to read the current scope.
 *
 * @example
 * ```typescript
 * import { ScopeContext } from '@stateloom/solid';
 *
 * // Direct context consumption (prefer useScope hook instead)
 * import { useContext } from 'solid-js';
 * const scope = useContext(ScopeContext);
 * ```
 *
 * @see {@link ScopeProvider} to provide a scope
 * @see {@link useScope} to consume the scope
 */
export const ScopeContext = createContext<Scope | undefined>(undefined);

/**
 * Provide a StateLoom scope to descendant components for SSR isolation.
 *
 * During server-side rendering, each request should use its own scope
 * to prevent state leaking between requests. Wrap your component tree
 * with `ScopeProvider` and pass the request-scoped scope.
 *
 * @param props - The provider props containing the scope and children.
 * @returns A Solid element wrapping children with the scope context.
 *
 * @example
 * ```typescript
 * import { createScope, signal } from '@stateloom/core';
 * import { ScopeProvider } from '@stateloom/solid';
 *
 * const count = signal(0);
 *
 * function App() {
 *   const scope = createScope();
 *   scope.set(count, 42);
 *
 *   return (
 *     <ScopeProvider scope={scope}>
 *       <Counter />
 *     </ScopeProvider>
 *   );
 * }
 * ```
 *
 * @remarks
 * - Nesting `ScopeProvider` components is supported — inner providers override outer ones.
 * - Implemented without JSX to avoid build-time JSX transform requirements.
 * - Uses `createComponent` from `solid-js` to invoke the context provider.
 *
 * @see {@link useScope} to read the current scope in a component
 */
export function ScopeProvider(props: ScopeProviderProps): JSX.Element {
  return ScopeContext.Provider({
    value: props.scope,
    get children() {
      return props.children;
    },
  });
}

/**
 * Read the current StateLoom scope from context.
 *
 * Returns the nearest ancestor `ScopeProvider`'s scope, or `undefined` if no
 * provider exists in the component tree.
 *
 * @returns The current scope, or `undefined` if no `ScopeProvider` is present.
 *
 * @example
 * ```typescript
 * import { useScope } from '@stateloom/solid';
 *
 * function MyComponent() {
 *   const scope = useScope();
 *   if (scope) {
 *     console.log('Rendering within a scope');
 *   }
 *   return <div />;
 * }
 * ```
 *
 * @see {@link ScopeProvider} to provide a scope
 */
export function useScope(): Scope | undefined {
  return useContext(ScopeContext);
}
