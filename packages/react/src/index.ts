import { createContext, createElement, useCallback, useContext, useSyncExternalStore } from 'react';
import { effect } from '@stateloom/core';
import type { Scope, Subscribable } from '@stateloom/core';
import type { ReactNode } from 'react';

// ---- Types ----

/**
 * Props for the {@link ScopeProvider} component.
 *
 * @example
 * ```tsx
 * import { createScope } from '@stateloom/core';
 * import { ScopeProvider } from '@stateloom/react';
 *
 * const scope = createScope();
 *
 * function App() {
 *   return (
 *     <ScopeProvider scope={scope}>
 *       <MyComponent />
 *     </ScopeProvider>
 *   );
 * }
 * ```
 *
 * @see {@link ScopeProvider}
 */
export type ScopeProviderProps = {
  /** The scope to provide to descendant components. */
  readonly scope: Scope;
  /** Child elements that can access the scope via `useScopeContext`. */
  readonly children: ReactNode;
};

// ---- Scope Context ----

/**
 * React context for StateLoom SSR scope isolation.
 *
 * Use {@link ScopeProvider} to provide a scope to descendant components
 * and {@link useScopeContext} to read the current scope.
 *
 * @example
 * ```tsx
 * import { ScopeContext } from '@stateloom/react';
 *
 * // Direct context consumption (prefer useScopeContext hook instead)
 * function MyComponent() {
 *   const scope = useContext(ScopeContext);
 *   // ...
 * }
 * ```
 *
 * @see {@link ScopeProvider} to provide a scope
 * @see {@link useScopeContext} to consume the scope
 */
export const ScopeContext = createContext<Scope | null>(null);

/**
 * Provide a StateLoom scope to descendant components for SSR isolation.
 *
 * During server-side rendering, each request should use its own scope
 * to prevent state leaking between requests. Wrap your component tree
 * with `ScopeProvider` and pass the request-scoped scope.
 *
 * @param props - The provider props containing the scope and children.
 * @returns A React element wrapping children with the scope context.
 *
 * @example
 * ```tsx
 * import { createScope, signal } from '@stateloom/core';
 * import { ScopeProvider, useSignal } from '@stateloom/react';
 *
 * const count = signal(0);
 *
 * // Server-side: each request gets its own scope
 * function handleRequest() {
 *   const scope = createScope();
 *   scope.set(count, 42);
 *
 *   return renderToString(
 *     <ScopeProvider scope={scope}>
 *       <App />
 *     </ScopeProvider>
 *   );
 * }
 * ```
 *
 * @remarks
 * - Nesting `ScopeProvider` components is supported — inner providers override outer ones.
 * - The scope is only used for `getServerSnapshot` in SSR. On the client,
 *   signals read their global values and subscribe normally.
 *
 * @see {@link useScopeContext} to read the current scope in a component
 */
export function ScopeProvider({ scope, children }: ScopeProviderProps) {
  return createElement(ScopeContext.Provider, { value: scope }, children);
}

/**
 * Read the current StateLoom scope from context.
 *
 * Returns the nearest ancestor `ScopeProvider`'s scope, or `null` if no
 * provider exists in the component tree.
 *
 * @returns The current scope, or `null` if no `ScopeProvider` is present.
 *
 * @example
 * ```tsx
 * import { useScopeContext } from '@stateloom/react';
 *
 * function MyComponent() {
 *   const scope = useScopeContext();
 *   if (scope) {
 *     console.log('Rendering within a scope');
 *   }
 *   return <div />;
 * }
 * ```
 *
 * @see {@link ScopeProvider} to provide a scope
 */
export function useScopeContext(): Scope | null {
  return useContext(ScopeContext);
}

// ---- useSignal ----

/**
 * Subscribe to a reactive value (signal or computed) in a React component.
 *
 * Bridges any `Subscribable<T>` from `@stateloom/core` to React via
 * `useSyncExternalStore`. The component re-renders whenever the
 * subscribable's value changes.
 *
 * @typeParam T - The type of the reactive value.
 * @param subscribable - A signal, computed, or any `Subscribable<T>` to subscribe to.
 * @returns The current value of the subscribable.
 *
 * @example
 * ```tsx
 * import { signal, computed } from '@stateloom/core';
 * import { useSignal } from '@stateloom/react';
 *
 * const count = signal(0);
 * const doubled = computed(() => count.get() * 2);
 *
 * function Counter() {
 *   const value = useSignal(count);
 *   const double = useSignal(doubled);
 *   return <div>{value} × 2 = {double}</div>;
 * }
 * ```
 *
 * @remarks
 * - Uses `useSyncExternalStore` for concurrent rendering compatibility.
 * - When inside a `ScopeProvider`, the server snapshot reads from the scope
 *   for SSR hydration safety.
 * - The subscribable's `subscribe` and `get` methods must be stable references
 *   (closure-based signals satisfy this automatically).
 *
 * @see {@link ScopeProvider} for SSR scope isolation
 */
export function useSignal<T>(subscribable: Subscribable<T>): T {
  const scope = useScopeContext();

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      // External subscribe handles signals (push model) and custom Subscribables.
      const unsub = subscribable.subscribe(() => {
        onStoreChange();
      });

      // Effect-based tracking handles computed signals (pull model).
      // Core's computed.subscribe() is lazy — subscribers are only notified
      // during .get() which triggers #refresh(). The effect ensures .get()
      // is called when dependencies change, which triggers refresh and
      // fires the external subscribe callback above.
      const dispose = effect(() => {
        subscribable.get();
        return undefined;
      });

      return () => {
        unsub();
        dispose();
      };
    },
    [subscribable],
  );

  const getSnapshot = useCallback(() => subscribable.get(), [subscribable]);

  return useSyncExternalStore(subscribe, getSnapshot, () =>
    scope ? scope.get(subscribable) : subscribable.get(),
  );
}
