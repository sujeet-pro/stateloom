import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="sl-header">
      <div class="sl-header-left">
        <a href="/stateloom/" class="sl-header-logo">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            style="width:24px;height:24px"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h7" />
          </svg>
          StateLoom
        </a>
        <nav class="sl-header-nav">
          <a href="/stateloom/guide/getting-started">Guide</a>
          <a href="/stateloom/api/core/">API</a>
          <a href="/stateloom/architecture/design-philosophy">Architecture</a>
          <a href="/stateloom/contributing/">Contributing</a>
        </nav>
      </div>
      <div class="sl-header-right">
        <a href="https://github.com/stateloom/stateloom" target="_blank" rel="noreferrer">
          <svg viewBox="0 0 16 16" fill="currentColor" style="width:20px;height:20px">
            <path
              d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
            />
          </svg>
        </a>
      </div>
    </header>

    <div class="sl-layout">
      <aside class="sl-sidebar">
        @for (group of navGroups; track group.label) {
          <div class="sl-sidebar-group">
            <div class="sl-sidebar-group-title">{{ group.label }}</div>
            <ul class="sl-sidebar-items">
              @for (item of group.items; track item.to) {
                <li>
                  <a
                    [routerLink]="item.to"
                    routerLinkActive="active"
                    [routerLinkActiveOptions]="item.to === '/' ? { exact: true } : { exact: false }"
                    class="sl-sidebar-link"
                  >
                    {{ item.label }}
                  </a>
                </li>
              }
            </ul>
          </div>
        }
      </aside>
      <main class="sl-content">
        <div class="sl-content-inner">
          <router-outlet />
        </div>
      </main>
    </div>
  `,
})
export class AppComponent {
  navGroups = [
    { label: 'Getting Started', items: [{ to: '/', label: 'Home' }] },
    { label: 'Core Primitives', items: [{ to: '/counter', label: 'Signals & Computed' }] },
    {
      label: 'Paradigm Adapters',
      items: [
        { to: '/todos', label: 'Store' },
        { to: '/user', label: 'Atom' },
        { to: '/settings', label: 'Proxy' },
      ],
    },
    {
      label: 'Middleware',
      items: [
        { to: '/scope', label: 'Scope' },
        { to: '/tab-sync', label: 'Tab Sync' },
      ],
    },
  ];
}
