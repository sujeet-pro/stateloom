import type { App, Plugin } from 'vue';
import type { StateloomPluginOptions } from './types.js';
import { SCOPE_KEY } from './scope-context.js';

/**
 * Vue plugin that installs StateLoom scope at the application level.
 *
 * When a `scope` is provided in the options, it becomes available
 * to every component via `useScope()`. This is the recommended way
 * to set up SSR scope for an entire application.
 *
 * @example Basic installation
 * ```typescript
 * import { createApp } from 'vue';
 * import { stateloomPlugin } from '@stateloom/vue';
 *
 * const app = createApp(App);
 * app.use(stateloomPlugin);
 * app.mount('#app');
 * ```
 *
 * @example With SSR scope
 * ```typescript
 * import { createApp } from 'vue';
 * import { stateloomPlugin } from '@stateloom/vue';
 * import { createScope } from '@stateloom/core';
 *
 * const app = createApp(App);
 * const scope = createScope();
 * app.use(stateloomPlugin, { scope });
 * app.mount('#app');
 * ```
 *
 * @remarks
 * - The plugin is safe to install without options for client-side-only apps.
 * - The scope provided via the plugin is retrievable with `useScope()`.
 *
 * @see {@link useScope} to access the scope in components
 * @see {@link StateloomPluginOptions} for configuration options
 */
export const stateloomPlugin: Plugin<[StateloomPluginOptions] | []> = {
  install(app: App, options?: StateloomPluginOptions) {
    if (options?.scope !== undefined) {
      app.provide(SCOPE_KEY, options.scope);
    }
  },
};
