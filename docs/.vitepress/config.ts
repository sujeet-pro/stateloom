import { defineConfig } from 'vitepress';
import { withMermaid } from 'vitepress-plugin-mermaid';

export default withMermaid(
  defineConfig({
    title: 'StateLoom',
    description: 'Universal State Management SDK',
    base: '/stateloom/',

    // Map README.md → index routes so GitHub renders them natively
    // while VitePress serves them as directory index pages
    rewrites: {
      'README.md': 'index.md',
      ':path(.*)/README.md': ':path/index.md',
    },

    // Ignore links to demo apps (built after VitePress) and example source dirs
    ignoreDeadLinks: [/\/demos\//, /\/examples\//],

    // Mermaid: browser-side rendering, zero SSR overhead
    mermaid: {
      theme: 'neutral',
    },
    mermaidPlugin: {
      class: 'mermaid',
    },

    // Pre-bundle mermaid to avoid indirect export errors
    vite: {
      optimizeDeps: {
        include: ['mermaid'],
      },
    },

    // Markdown: Shiki code highlighting features
    // VitePress's built-in Shiki provides: line highlighting, diffs,
    // focus, collapsible sections, line numbers, code groups with titles
    markdown: {
      lineNumbers: false, // opt-in per block with :line-numbers
    },

    themeConfig: {
      nav: [
        { text: 'Guide', link: '/guide/getting-started' },
        { text: 'Demos', link: '/guide/demos' },
        { text: 'API', link: '/api/core/' },
        { text: 'Architecture', link: '/architecture/design-philosophy' },
        { text: 'Contributing', link: '/contributing/' },
      ],
      sidebar: {
        '/guide/': [
          {
            text: 'Introduction',
            items: [
              { text: 'Getting Started', link: '/guide/getting-started' },
              { text: 'Live Demos', link: '/guide/demos' },
            ],
          },
          {
            text: 'Framework Guides',
            items: [
              { text: 'Vanilla JS', link: '/guide/vanilla-js' },
              { text: 'React + Vite', link: '/guide/react-vite' },
              { text: 'Next.js (SSR)', link: '/guide/nextjs' },
              { text: 'Vue', link: '/guide/vue' },
              { text: 'SolidJS', link: '/guide/solid' },
              { text: 'Svelte', link: '/guide/svelte' },
              { text: 'Angular', link: '/guide/angular' },
              { text: 'Astro', link: '/guide/astro' },
            ],
          },
        ],
        '/api/': [
          {
            text: 'Core',
            items: [{ text: '@stateloom/core', link: '/api/core/' }],
          },
          {
            text: 'Paradigms',
            items: [
              { text: '@stateloom/store', link: '/api/store/' },
              { text: '@stateloom/atom', link: '/api/atom/' },
              { text: '@stateloom/proxy', link: '/api/proxy/' },
            ],
          },
          {
            text: 'Framework Adapters',
            items: [
              { text: 'Overview', link: '/api/adapters/' },
              { text: '@stateloom/react', link: '/api/react/' },
              { text: '@stateloom/vue', link: '/api/vue/' },
              { text: '@stateloom/solid', link: '/api/solid/' },
              { text: '@stateloom/svelte', link: '/api/svelte/' },
              { text: '@stateloom/angular', link: '/api/angular/' },
            ],
          },
          {
            text: 'Middleware',
            items: [
              { text: 'Overview', link: '/api/middleware-ecosystem/' },
              { text: '@stateloom/devtools', link: '/api/devtools/' },
              { text: '@stateloom/persist', link: '/api/persist/' },
              { text: '@stateloom/persist-redis', link: '/api/persist-redis/' },
              { text: '@stateloom/history', link: '/api/history/' },
              { text: '@stateloom/immer', link: '/api/immer/' },
              { text: '@stateloom/telemetry', link: '/api/telemetry/' },
              { text: '@stateloom/tab-sync', link: '/api/tab-sync/' },
            ],
          },
          {
            text: 'Platform',
            items: [
              { text: '@stateloom/server', link: '/api/server/' },
              { text: '@stateloom/testing', link: '/api/testing/' },
            ],
          },
        ],
        '/architecture/': [
          {
            text: 'High-Level Design',
            items: [
              {
                text: 'Design Philosophy',
                link: '/architecture/design-philosophy',
              },
              {
                text: 'Architecture Overview',
                link: '/architecture/architecture-overview',
              },
              { text: 'Layer Scoping', link: '/architecture/layer-scoping' },
            ],
          },
          {
            text: 'Core',
            items: [{ text: 'Core', link: '/architecture/core-design' }],
          },
          {
            text: 'Paradigms',
            items: [
              { text: 'Store', link: '/architecture/store-design' },
              { text: 'Atom', link: '/architecture/atom-design' },
              { text: 'Proxy', link: '/architecture/proxy-design' },
            ],
          },
          {
            text: 'Framework Adapters',
            items: [
              { text: 'Overview', link: '/architecture/adapters-overview' },
              { text: 'React', link: '/architecture/react-design' },
              { text: 'Vue', link: '/architecture/vue-design' },
              { text: 'Solid', link: '/architecture/solid-design' },
              { text: 'Svelte', link: '/architecture/svelte-design' },
              { text: 'Angular', link: '/architecture/angular-design' },
            ],
          },
          {
            text: 'Middleware',
            items: [
              { text: 'Overview', link: '/architecture/middleware-overview' },
              { text: 'Devtools', link: '/architecture/devtools-design' },
              { text: 'Persist', link: '/architecture/persist-design' },
              { text: 'History', link: '/architecture/history-design' },
              { text: 'Immer', link: '/architecture/immer-design' },
              { text: 'Telemetry', link: '/architecture/telemetry-design' },
              { text: 'Tab Sync', link: '/architecture/tab-sync-design' },
            ],
          },
          {
            text: 'Platform',
            items: [
              { text: 'Server', link: '/architecture/server-design' },
              {
                text: 'Persist Redis',
                link: '/architecture/persist-redis-design',
              },
              { text: 'Testing', link: '/architecture/testing-design' },
            ],
          },
        ],
        '/contributing/': [
          {
            text: 'Getting Started',
            items: [{ text: 'Contribution Guide', link: '/contributing/' }],
          },
          {
            text: 'Standards',
            items: [
              {
                text: 'Coding Guidelines',
                link: '/contributing/coding-guidelines',
              },
              {
                text: 'Testing Guidelines',
                link: '/contributing/testing-guidelines',
              },
              {
                text: 'Documentation Guidelines',
                link: '/contributing/documentation-guidelines',
              },
            ],
          },
          {
            text: 'Tooling',
            items: [
              {
                text: 'Monorepo Tooling',
                link: '/contributing/monorepo-tooling',
              },
            ],
          },
        ],
      },
      socialLinks: [{ icon: 'github', link: 'https://github.com/stateloom/stateloom' }],
    },
  }),
);
