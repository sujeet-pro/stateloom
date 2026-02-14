<script lang="ts">
  import { currentRoute, isActive } from './router';

  const DOCS_BASE = '/stateloom';

  const NAV_GROUPS = [
    { label: 'Getting Started', items: [{ to: '/', label: 'Home' }] },
    { label: 'Core Primitives', items: [{ to: '/counter', label: 'Signals & Computed' }] },
    { label: 'Paradigm Adapters', items: [
      { to: '/todos', label: 'Store' },
      { to: '/profile', label: 'Atom' },
      { to: '/settings', label: 'Proxy' },
    ]},
  ];
</script>

<header class="sl-header">
  <div class="sl-header-left">
    <a href="{DOCS_BASE}/" class="sl-header-logo">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 2L2 7l10 5 10-5-10-5z"/>
        <path d="M2 17l10 5 10-5"/>
        <path d="M2 12l10 5 10-5"/>
      </svg>
      StateLoom
    </a>
    <nav class="sl-header-nav">
      <a href="{DOCS_BASE}/guide/getting-started.html">Guide</a>
      <a href="{DOCS_BASE}/api/">API</a>
      <a href="{DOCS_BASE}/architecture/architecture-overview.html">Architecture</a>
      <a href="{DOCS_BASE}/contributing/coding-guidelines.html">Contributing</a>
    </nav>
  </div>
  <div class="sl-header-right">
    <a href="https://github.com/pnpmfile/stateloom" target="_blank" rel="noopener noreferrer">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
        <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
      </svg>
    </a>
  </div>
</header>

<div class="sl-layout">
  <aside class="sl-sidebar">
    {#each NAV_GROUPS as group}
      <div class="sl-sidebar-group">
        <div class="sl-sidebar-group-title">{group.label}</div>
        <ul class="sl-sidebar-items">
          {#each group.items as item}
            <li>
              <a
                href="#{item.to}"
                class="sl-sidebar-link"
                class:active={isActive(item.to, $currentRoute)}
              >
                {item.label}
              </a>
            </li>
          {/each}
        </ul>
      </div>
    {/each}
  </aside>

  <main class="sl-content">
    <div class="sl-content-inner">
      <slot />
    </div>
  </main>
</div>

<style>
  :global(*),
  :global(*::before),
  :global(*::after) {
    box-sizing: border-box;
    margin: 0;
  }

  :global(:root) {
    --sl-c-brand: #3451b2;
    --sl-c-brand-light: #3a5ccc;
    --sl-c-brand-dark: #2c4096;
    --sl-c-bg: #ffffff;
    --sl-c-bg-soft: #f6f6f7;
    --sl-c-text: #213547;
    --sl-c-text-light: #596774;
    --sl-c-text-lighter: #8e99a4;
    --sl-c-border: #e2e2e3;
    --sl-c-border-dark: #c2c2c4;
    --sl-header-height: 64px;
    --sl-sidebar-width: 252px;
    --sl-font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto,
      Oxygen, Ubuntu, Cantarell, 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
      sans-serif;
    --sl-font-mono: 'JetBrains Mono', 'Fira Code', Menlo, Monaco, Consolas,
      'Courier New', monospace;
    --sl-code-bg: #292b30;
    --sl-code-text: #c9d1d9;
  }

  :global(body) {
    font-family: var(--sl-font-family);
    font-size: 16px;
    line-height: 1.7;
    color: var(--sl-c-text);
    background: var(--sl-c-bg);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  :global(.sl-header) {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 100;
    height: var(--sl-header-height);
    background: var(--sl-c-bg);
    border-bottom: 1px solid var(--sl-c-border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 24px;
  }

  :global(.sl-header-left) {
    display: flex;
    align-items: center;
    gap: 24px;
  }

  :global(.sl-header-logo) {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 600;
    color: var(--sl-c-text);
    text-decoration: none;
  }

  :global(.sl-header-logo:hover) {
    color: var(--sl-c-brand);
  }

  :global(.sl-header-logo svg) {
    width: 24px;
    height: 24px;
  }

  :global(.sl-header-nav) {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  :global(.sl-header-nav a) {
    padding: 4px 12px;
    font-size: 14px;
    font-weight: 500;
    color: var(--sl-c-text-light);
    text-decoration: none;
    border-radius: 6px;
    transition: color 0.15s, background-color 0.15s;
  }

  :global(.sl-header-nav a:hover) {
    color: var(--sl-c-brand);
    background: var(--sl-c-bg-soft);
  }

  :global(.sl-header-right) {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  :global(.sl-header-right a) {
    display: flex;
    align-items: center;
    color: var(--sl-c-text-light);
    transition: color 0.15s;
  }

  :global(.sl-header-right a:hover) {
    color: var(--sl-c-text);
  }

  :global(.sl-header-right svg) {
    width: 20px;
    height: 20px;
  }

  :global(.sl-layout) {
    display: flex;
    min-height: 100vh;
    padding-top: var(--sl-header-height);
  }

  :global(.sl-sidebar) {
    position: fixed;
    top: var(--sl-header-height);
    left: 0;
    bottom: 0;
    width: var(--sl-sidebar-width);
    overflow-y: auto;
    padding: 24px 20px 24px 24px;
    border-right: 1px solid var(--sl-c-border);
    background: var(--sl-c-bg);
  }

  :global(.sl-sidebar-group) {
    margin-bottom: 20px;
  }

  :global(.sl-sidebar-group-title) {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--sl-c-text);
    padding: 0 0 4px 8px;
    margin-bottom: 4px;
  }

  :global(.sl-sidebar-items) {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  :global(.sl-sidebar-link) {
    display: block;
    padding: 4px 8px;
    font-size: 14px;
    font-weight: 400;
    color: var(--sl-c-text-light);
    text-decoration: none;
    border-radius: 4px;
    transition: color 0.15s, background-color 0.15s;
    line-height: 1.5;
  }

  :global(.sl-sidebar-link:hover) {
    color: var(--sl-c-brand);
    background: var(--sl-c-bg-soft);
  }

  :global(.sl-sidebar-link.active) {
    color: var(--sl-c-brand);
    font-weight: 600;
    background: transparent;
  }

  :global(.sl-content) {
    flex: 1;
    margin-left: var(--sl-sidebar-width);
    padding: 32px 48px 64px;
    max-width: 100%;
    min-width: 0;
  }

  :global(.sl-content-inner) {
    max-width: 740px;
    margin: 0 auto;
  }

  :global(.sl-code-block) {
    margin: 16px 0;
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid var(--sl-c-border);
  }

  :global(.sl-code-block summary) {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
    font-size: 13px;
    font-weight: 600;
    color: var(--sl-c-text);
    background: var(--sl-c-bg-soft);
    cursor: pointer;
    user-select: none;
    border: none;
    list-style: none;
  }

  :global(.sl-code-block summary::-webkit-details-marker) {
    display: none;
  }

  :global(.sl-code-block summary::before) {
    content: '';
    display: inline-block;
    width: 0;
    height: 0;
    border-left: 5px solid var(--sl-c-text-lighter);
    border-top: 4px solid transparent;
    border-bottom: 4px solid transparent;
    transition: transform 0.15s;
  }

  :global(.sl-code-block[open] summary::before) {
    transform: rotate(90deg);
  }

  :global(.sl-code-block pre) {
    margin: 0;
    padding: 16px 20px;
    background: var(--sl-code-bg);
    color: var(--sl-code-text);
    font-family: var(--sl-font-mono);
    font-size: 13px;
    line-height: 1.6;
    overflow-x: auto;
    border-top: 1px solid var(--sl-c-border);
  }

  :global(.sl-code-block code) {
    font-family: inherit;
  }

  :global(.sl-code-block .hljs) {
    background: transparent;
    padding: 0;
  }

  :global(.sl-info-box) {
    margin-top: 24px;
    padding: 20px;
    border-radius: 8px;
    border: 1px solid #b8c8e8;
    background: #f0f4ff;
  }

  :global(.sl-info-box h3) {
    margin: 0 0 8px;
    font-size: 14px;
    font-weight: 600;
    color: #1e3a5f;
  }

  :global(.sl-info-box ul) {
    margin: 0;
    padding-left: 20px;
  }

  :global(.sl-info-box li) {
    margin-bottom: 6px;
    font-size: 14px;
    color: #2d4a6f;
    line-height: 1.6;
  }

  :global(.sl-info-box code) {
    font-family: var(--sl-font-mono);
    font-size: 12px;
    background: rgba(27, 68, 126, 0.1);
    padding: 1px 5px;
    border-radius: 3px;
  }

  :global(.sl-try-box) {
    margin-top: 16px;
    padding: 20px;
    border-radius: 8px;
    border: 1px solid #e5c07b;
    background: #fef9ef;
  }

  :global(.sl-try-box h3) {
    margin: 0 0 4px;
    font-size: 14px;
    font-weight: 600;
    color: #7c5c00;
  }

  :global(.sl-try-box p) {
    margin: 0;
    font-size: 14px;
    color: #6b5200;
    line-height: 1.6;
  }

  :global(.sl-page-header) {
    margin-bottom: 32px;
  }

  :global(.sl-page-header h1) {
    font-size: 28px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--sl-c-text);
    margin-bottom: 8px;
  }

  :global(.sl-page-header p) {
    font-size: 15px;
    color: var(--sl-c-text-light);
    line-height: 1.7;
    max-width: 600px;
  }

  :global(.sl-page-header .sl-badges) {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 12px;
  }

  :global(.sl-badge) {
    display: inline-block;
    padding: 2px 10px;
    font-size: 12px;
    font-weight: 500;
    border-radius: 999px;
    background: #eff1fe;
    color: var(--sl-c-brand);
  }

  :global(.sl-badge--mw) {
    background: #fef3e2;
    color: #92610a;
  }

  :global(.sl-demo-card) {
    background: var(--sl-c-bg);
    border: 1px solid var(--sl-c-border);
    border-radius: 8px;
    padding: 24px;
  }

  :global(.sl-demo-card h2) {
    font-size: 16px;
    font-weight: 600;
    color: var(--sl-c-text);
    margin-bottom: 16px;
  }

  :global(.sl-home-grid) {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 16px;
    margin-top: 32px;
  }

  :global(.sl-home-card) {
    display: block;
    padding: 20px;
    border: 1px solid var(--sl-c-border);
    border-radius: 8px;
    text-decoration: none;
    color: inherit;
    transition: border-color 0.15s, box-shadow 0.15s;
  }

  :global(.sl-home-card:hover) {
    border-color: var(--sl-c-brand-light);
    box-shadow: 0 2px 12px rgba(52, 81, 178, 0.08);
  }

  :global(.sl-home-card h3) {
    font-size: 15px;
    font-weight: 600;
    color: var(--sl-c-text);
    margin-bottom: 6px;
  }

  :global(.sl-home-card:hover h3) {
    color: var(--sl-c-brand);
  }

  :global(.sl-home-card p) {
    font-size: 13px;
    color: var(--sl-c-text-light);
    line-height: 1.6;
    margin-bottom: 10px;
  }

  :global(.sl-badges) {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  /* Component styles from original App.svelte */
  :global(.card) {
    background: #fff;
    border-radius: 8px;
    padding: 1.5rem;
    margin-bottom: 1.5rem;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  }

  :global(.card h2) {
    margin-top: 0;
    font-size: 1.1rem;
    color: #333;
    border-bottom: 1px solid #eee;
    padding-bottom: 0.5rem;
  }

  :global(.button-group) {
    display: flex;
    gap: 0.5rem;
  }

  :global(button) {
    padding: 0.4rem 0.8rem;
    border: 1px solid #ddd;
    border-radius: 4px;
    background: #fff;
    cursor: pointer;
    font-size: 0.9rem;
  }

  :global(button:hover) {
    background: #f0f0f0;
  }

  :global(button.active) {
    background: #213547;
    color: #fff;
    border-color: #213547;
  }

  :global(input[type='text']),
  :global(input:not([type])) {
    padding: 0.4rem 0.6rem;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 0.9rem;
  }

  :global(.todo-input) {
    display: flex;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
  }

  :global(.todo-input input) {
    flex: 1;
  }

  :global(.filter-group) {
    display: flex;
    gap: 0.25rem;
    margin-bottom: 0.75rem;
  }

  :global(.filter-group button) {
    font-size: 0.8rem;
    text-transform: capitalize;
  }

  :global(.todo-list) {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  :global(.todo-list li) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.3rem 0;
    border-bottom: 1px solid #f0f0f0;
  }

  :global(.todo-list label.done) {
    text-decoration: line-through;
    color: #999;
  }

  :global(.remove) {
    border: none;
    background: none;
    color: #e74c3c;
    font-weight: bold;
    cursor: pointer;
    padding: 0.2rem 0.4rem;
  }

  :global(.empty) {
    color: #999;
    font-style: italic;
  }

  :global(.form-group) {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-bottom: 1rem;
  }

  :global(.form-group label) {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  :global(.settings-grid) {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    margin-bottom: 1rem;
  }

  :global(.settings-grid > div) {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  :global(.snapshot) {
    background: #f5f5f5;
    padding: 0.75rem;
    border-radius: 4px;
    font-size: 0.8rem;
    overflow: auto;
  }

  @media (max-width: 960px) {
    :global(.sl-sidebar) {
      display: none;
    }

    :global(.sl-content) {
      margin-left: 0;
      padding: 24px 20px 48px;
    }

    :global(.sl-header-nav) {
      display: none;
    }
  }
</style>
