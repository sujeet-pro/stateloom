import {
  InjectionToken,
  inject,
  makeEnvironmentProviders,
  type EnvironmentProviders,
} from '@angular/core';
import type { Scope } from '@stateloom/core';

/**
 * Injection token for the StateLoom `Scope`.
 *
 * Provide this token at the application or environment level to enable
 * SSR scope isolation. Components and services can inject the scope
 * via `injectScope()` or directly via `inject(STATELOOM_SCOPE)`.
 *
 * @example
 * ```typescript
 * import { STATELOOM_SCOPE } from '@stateloom/angular';
 * import { createScope } from '@stateloom/core';
 *
 * // In app config
 * bootstrapApplication(AppComponent, {
 *   providers: [
 *     { provide: STATELOOM_SCOPE, useValue: createScope() },
 *   ],
 * });
 * ```
 *
 * @see {@link provideStateloomScope} for a convenience provider factory
 * @see {@link injectScope} to read the scope in a component
 */
export const STATELOOM_SCOPE = new InjectionToken<Scope>('STATELOOM_SCOPE');

/**
 * Create environment providers for a StateLoom scope.
 *
 * Use this in `bootstrapApplication` or route-level providers to make
 * a `Scope` available via dependency injection throughout the application.
 *
 * @param scope - The scope instance to provide. Required.
 * @returns Angular environment providers that register the scope.
 *
 * @example
 * ```typescript
 * import { provideStateloomScope } from '@stateloom/angular';
 * import { createScope } from '@stateloom/core';
 *
 * bootstrapApplication(AppComponent, {
 *   providers: [
 *     provideStateloomScope(createScope()),
 *   ],
 * });
 * ```
 *
 * @see {@link injectScope} to consume the provided scope
 */
export function provideStateloomScope(scope: Scope): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: STATELOOM_SCOPE, useValue: scope }]);
}

/**
 * Inject the StateLoom scope from the current injector.
 *
 * Returns `undefined` if no scope has been provided. Must be called
 * in an injection context (component constructor, factory function,
 * or `runInInjectionContext`).
 *
 * @returns The provided `Scope`, or `undefined` if none is available.
 *
 * @example
 * ```typescript
 * import { Component } from '@angular/core';
 * import { injectScope } from '@stateloom/angular';
 *
 * @Component({ template: '...' })
 * export class MyComponent {
 *   private readonly scope = injectScope();
 * }
 * ```
 *
 * @see {@link provideStateloomScope} to provide the scope
 */
export function injectScope(): Scope | undefined {
  return inject(STATELOOM_SCOPE, { optional: true }) ?? undefined;
}
