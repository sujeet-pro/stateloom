<script setup lang="ts">
import { RouterLink, RouterView, useRoute } from 'vue-router';
import { computed } from 'vue';

const route = useRoute();

const sidebarGroups = [
  {
    title: 'Getting Started',
    items: [{ label: 'Home', to: '/' }],
  },
  {
    title: 'Core Primitives',
    items: [{ label: 'Signals & Computed', to: '/counter' }],
  },
  {
    title: 'Paradigm Adapters',
    items: [
      { label: 'Store', to: '/todos' },
      { label: 'Atom', to: '/profile' },
      { label: 'Proxy', to: '/settings' },
    ],
  },
];

function isActive(to: string): boolean {
  return route.path === to;
}
</script>

<template>
  <header class="sl-header">
    <div class="sl-header-left">
      <a href="/stateloom/" class="sl-header-logo">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2L2 7l10 5 10-5-10-5z" />
          <path d="M2 17l10 5 10-5" />
          <path d="M2 12l10 5 10-5" />
        </svg>
        StateLoom
      </a>
      <nav class="sl-header-nav">
        <a href="/stateloom/guide/getting-started">Guide</a>
        <a href="/stateloom/api/">API</a>
        <a href="/stateloom/architecture/architecture-overview">Architecture</a>
        <a href="/stateloom/contributing/coding-guidelines">Contributing</a>
      </nav>
    </div>
    <div class="sl-header-right">
      <a href="https://github.com/sujeet-pro/stateloom" target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
        </svg>
      </a>
    </div>
  </header>

  <div class="sl-layout">
    <aside class="sl-sidebar">
      <div v-for="group in sidebarGroups" :key="group.title" class="sl-sidebar-group">
        <div class="sl-sidebar-group-title">{{ group.title }}</div>
        <ul class="sl-sidebar-items">
          <li v-for="item in group.items" :key="item.to">
            <RouterLink :to="item.to" class="sl-sidebar-link" :class="{ active: isActive(item.to) }">
              {{ item.label }}
            </RouterLink>
          </li>
        </ul>
      </div>
    </aside>

    <main class="sl-content">
      <div class="sl-content-inner">
        <RouterView />
      </div>
    </main>
  </div>
</template>

<style>
/*
 * StateLoom Examples — Shared Layout CSS
 * Matches VitePress default theme styling.
 */

/* -- CSS Custom Properties -- */
:root {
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

/* -- Reset -- */
*,
*::before,
*::after {
  box-sizing: border-box;
  margin: 0;
}

body {
  font-family: var(--sl-font-family);
  font-size: 16px;
  line-height: 1.7;
  color: var(--sl-c-text);
  background: var(--sl-c-bg);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* -- Header -- */
.sl-header {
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

.sl-header-left {
  display: flex;
  align-items: center;
  gap: 24px;
}

.sl-header-logo {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: var(--sl-c-text);
  text-decoration: none;
}

.sl-header-logo:hover {
  color: var(--sl-c-brand);
}

.sl-header-logo svg {
  width: 24px;
  height: 24px;
}

.sl-header-nav {
  display: flex;
  align-items: center;
  gap: 4px;
}

.sl-header-nav a {
  padding: 4px 12px;
  font-size: 14px;
  font-weight: 500;
  color: var(--sl-c-text-light);
  text-decoration: none;
  border-radius: 6px;
  transition: color 0.15s, background-color 0.15s;
}

.sl-header-nav a:hover {
  color: var(--sl-c-brand);
  background: var(--sl-c-bg-soft);
}

.sl-header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.sl-header-right a {
  display: flex;
  align-items: center;
  color: var(--sl-c-text-light);
  transition: color 0.15s;
}

.sl-header-right a:hover {
  color: var(--sl-c-text);
}

.sl-header-right svg {
  width: 20px;
  height: 20px;
}

/* -- Layout -- */
.sl-layout {
  display: flex;
  min-height: 100vh;
  padding-top: var(--sl-header-height);
}

/* -- Sidebar -- */
.sl-sidebar {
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

.sl-sidebar-group {
  margin-bottom: 20px;
}

.sl-sidebar-group-title {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--sl-c-text);
  padding: 0 0 4px 8px;
  margin-bottom: 4px;
}

.sl-sidebar-items {
  list-style: none;
  padding: 0;
  margin: 0;
}

.sl-sidebar-link {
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

.sl-sidebar-link:hover {
  color: var(--sl-c-brand);
  background: var(--sl-c-bg-soft);
}

.sl-sidebar-link.active {
  color: var(--sl-c-brand);
  font-weight: 600;
  background: transparent;
}

/* -- Content -- */
.sl-content {
  flex: 1;
  margin-left: var(--sl-sidebar-width);
  padding: 32px 48px 64px;
  max-width: 100%;
  min-width: 0;
}

.sl-content-inner {
  max-width: 740px;
  margin: 0 auto;
}

/* -- Code Block -- */
.sl-code-block {
  margin: 16px 0;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--sl-c-border);
}

.sl-code-block summary {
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

.sl-code-block summary::-webkit-details-marker {
  display: none;
}

.sl-code-block summary::before {
  content: '';
  display: inline-block;
  width: 0;
  height: 0;
  border-left: 5px solid var(--sl-c-text-lighter);
  border-top: 4px solid transparent;
  border-bottom: 4px solid transparent;
  transition: transform 0.15s;
}

.sl-code-block[open] summary::before {
  transform: rotate(90deg);
}

.sl-code-block pre {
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

.sl-code-block code {
  font-family: inherit;
}

.sl-code-block .hljs {
  background: transparent;
  padding: 0;
}

/* -- Info Box (How it works) -- */
.sl-info-box {
  margin-top: 24px;
  padding: 20px;
  border-radius: 8px;
  border: 1px solid #b8c8e8;
  background: #f0f4ff;
}

.sl-info-box h3 {
  margin: 0 0 8px;
  font-size: 14px;
  font-weight: 600;
  color: #1e3a5f;
}

.sl-info-box ul {
  margin: 0;
  padding-left: 20px;
}

.sl-info-box li {
  margin-bottom: 6px;
  font-size: 14px;
  color: #2d4a6f;
  line-height: 1.6;
}

.sl-info-box code {
  font-family: var(--sl-font-mono);
  font-size: 12px;
  background: rgba(27, 68, 126, 0.1);
  padding: 1px 5px;
  border-radius: 3px;
}

/* -- Try It Box -- */
.sl-try-box {
  margin-top: 16px;
  padding: 20px;
  border-radius: 8px;
  border: 1px solid #e5c07b;
  background: #fef9ef;
}

.sl-try-box h3 {
  margin: 0 0 4px;
  font-size: 14px;
  font-weight: 600;
  color: #7c5c00;
}

.sl-try-box p {
  margin: 0;
  font-size: 14px;
  color: #6b5200;
  line-height: 1.6;
}

/* -- Page Header -- */
.sl-page-header {
  margin-bottom: 32px;
}

.sl-page-header h1 {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--sl-c-text);
  margin-bottom: 8px;
}

.sl-page-header p {
  font-size: 15px;
  color: var(--sl-c-text-light);
  line-height: 1.7;
  max-width: 600px;
}

.sl-page-header .sl-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
}

.sl-badge {
  display: inline-block;
  padding: 2px 10px;
  font-size: 12px;
  font-weight: 500;
  border-radius: 999px;
  background: #eff1fe;
  color: var(--sl-c-brand);
}

.sl-badge--mw {
  background: #fef3e2;
  color: #92610a;
}

/* -- Demo Card -- */
.sl-demo-card {
  background: var(--sl-c-bg);
  border: 1px solid var(--sl-c-border);
  border-radius: 8px;
  padding: 24px;
}

.sl-demo-card h2 {
  font-size: 16px;
  font-weight: 600;
  color: var(--sl-c-text);
  margin-bottom: 16px;
}

/* -- Home Page Grid -- */
.sl-home-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
  margin-top: 32px;
}

.sl-home-card {
  display: block;
  padding: 20px;
  border: 1px solid var(--sl-c-border);
  border-radius: 8px;
  text-decoration: none;
  color: inherit;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.sl-home-card:hover {
  border-color: var(--sl-c-brand-light);
  box-shadow: 0 2px 12px rgba(52, 81, 178, 0.08);
}

.sl-home-card h3 {
  font-size: 15px;
  font-weight: 600;
  color: var(--sl-c-text);
  margin-bottom: 6px;
}

.sl-home-card:hover h3 {
  color: var(--sl-c-brand);
}

.sl-home-card p {
  font-size: 13px;
  color: var(--sl-c-text-light);
  line-height: 1.6;
  margin-bottom: 10px;
}

/* -- Component styles (carried from original App.vue) -- */
.card {
  background: #fff;
  border-radius: 8px;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.card h2 {
  margin-top: 0;
  font-size: 1.1rem;
  color: #333;
  border-bottom: 1px solid #eee;
  padding-bottom: 0.5rem;
}

.button-group {
  display: flex;
  gap: 0.5rem;
}

button {
  padding: 0.4rem 0.8rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  background: #fff;
  cursor: pointer;
  font-size: 0.9rem;
}

button:hover {
  background: #f0f0f0;
}

button.active {
  background: #213547;
  color: #fff;
  border-color: #213547;
}

input[type='text'],
input:not([type]) {
  padding: 0.4rem 0.6rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 0.9rem;
}

.todo-input {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.todo-input input {
  flex: 1;
}

.filter-group {
  display: flex;
  gap: 0.25rem;
  margin-bottom: 0.75rem;
}

.filter-group button {
  font-size: 0.8rem;
  text-transform: capitalize;
}

.todo-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.todo-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.3rem 0;
  border-bottom: 1px solid #f0f0f0;
}

.todo-list label.done {
  text-decoration: line-through;
  color: #999;
}

.remove {
  border: none;
  background: none;
  color: #e74c3c;
  font-weight: bold;
  cursor: pointer;
  padding: 0.2rem 0.4rem;
}

.empty {
  color: #999;
  font-style: italic;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.form-group label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.settings-grid {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.settings-grid > div {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.snapshot {
  background: #f5f5f5;
  padding: 0.75rem;
  border-radius: 4px;
  font-size: 0.8rem;
  overflow: auto;
}

/* -- Responsive -- */
@media (max-width: 960px) {
  .sl-sidebar {
    display: none;
  }

  .sl-content {
    margin-left: 0;
    padding: 24px 20px 48px;
  }

  .sl-header-nav {
    display: none;
  }
}
</style>
