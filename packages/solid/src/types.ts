import type { Scope } from '@stateloom/core';
import type { JSX } from 'solid-js';

/**
 * Props for the {@link ScopeProvider} component.
 *
 * @example
 * ```typescript
 * import { createScope } from '@stateloom/core';
 * import { ScopeProvider } from '@stateloom/solid';
 *
 * const scope = createScope();
 *
 * const App = () => (
 *   <ScopeProvider scope={scope}>
 *     <MyComponent />
 *   </ScopeProvider>
 * );
 * ```
 *
 * @see {@link ScopeProvider}
 */
export type ScopeProviderProps = {
  /** The scope to provide to descendant components. */
  readonly scope: Scope;
  /** Child elements that can access the scope via `useScope`. */
  readonly children: JSX.Element;
};
