import type { Scope } from '@stateloom/core';

/**
 * Options for the StateLoom Vue plugin.
 *
 * Pass these when installing the plugin via `app.use(stateloomPlugin, options)`.
 *
 * @example
 * ```typescript
 * import { createApp } from 'vue';
 * import { stateloomPlugin } from '@stateloom/vue';
 * import { createScope } from '@stateloom/core';
 *
 * const app = createApp(App);
 * const scope = createScope();
 * app.use(stateloomPlugin, { scope });
 * ```
 */
export type StateloomPluginOptions = {
  /**
   * SSR scope to provide to the entire application.
   *
   * When set, the scope is available in any component via `useScope()`.
   */
  readonly scope?: Scope;
};
