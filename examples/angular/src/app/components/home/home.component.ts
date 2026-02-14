import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="sl-page-header">
      <h1>StateLoom + Angular Examples</h1>
      <p>Interactive examples demonstrating state management with Angular's DI-based scope.</p>
    </div>
    <div class="sl-home-grid">
      @for (ex of examples; track ex.to) {
        <a [routerLink]="ex.to" class="sl-home-card">
          <h3>{{ ex.title }}</h3>
          <p>{{ ex.description }}</p>
          <div class="sl-badges">
            @for (pkg of ex.packages; track pkg) {
              <span class="sl-badge">{{ pkg }}</span>
            }
          </div>
        </a>
      }
    </div>
  `,
})
export class HomeComponent {
  examples = [
    {
      title: 'Signals & Computed',
      to: '/counter',
      packages: ['@stateloom/core', '@stateloom/angular'],
      description: 'Reactive primitives with signal() and computed().',
    },
    {
      title: 'Store (Todos)',
      to: '/todos',
      packages: ['@stateloom/store', '@stateloom/angular'],
      description: 'Zustand-like single-object store with middleware.',
    },
    {
      title: 'Atom (User Profile)',
      to: '/user',
      packages: ['@stateloom/atom', '@stateloom/angular'],
      description: 'Jotai-like bottom-up atoms with derived computations.',
    },
    {
      title: 'Proxy (Settings)',
      to: '/settings',
      packages: ['@stateloom/proxy', '@stateloom/angular'],
      description: 'Valtio-like mutable proxy with automatic tracking.',
    },
    {
      title: 'Scope',
      to: '/scope',
      packages: ['@stateloom/core', '@stateloom/angular'],
      description: 'Per-request state isolation for SSR.',
    },
    {
      title: 'Tab Sync',
      to: '/tab-sync',
      packages: ['@stateloom/tab-sync', '@stateloom/angular'],
      description: 'Synchronize state across browser tabs.',
    },
  ];
}
