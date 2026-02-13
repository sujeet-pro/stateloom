import { Component, type Signal as AngularSignal } from '@angular/core';
import { injectStore } from '@stateloom/angular';
import { sharedStore } from '../../state/tab-sync.js';

/**
 * Tab sync component demonstrating:
 * - `broadcast` middleware for cross-tab state synchronization
 * - `injectStore` with selectors to read synced state
 * - Open this page in multiple browser tabs to see changes sync
 */
@Component({
  selector: 'app-tab-sync',
  standalone: true,
  template: `
    <section>
      <h2>Cross-Tab Sync (BroadcastChannel)</h2>
      <p><em>Open this page in two or more tabs. Changes sync instantly.</em></p>

      <div>
        <h3>Shared Counter</h3>
        <p>
          Count: <strong>{{ count() }}</strong>
        </p>
        <button (click)="onDecrement()">-1</button>
        <button (click)="onIncrement()">+1</button>
      </div>

      <div>
        <h3>Shared Theme</h3>
        <p>
          Current: <strong>{{ theme() }}</strong>
        </p>
        <button (click)="setTheme('light')">Light</button>
        <button (click)="setTheme('dark')">Dark</button>
      </div>
    </section>
  `,
})
export class TabSyncComponent {
  readonly count: AngularSignal<number> = injectStore(sharedStore, (s) => s.count);
  readonly theme: AngularSignal<'light' | 'dark'> = injectStore(sharedStore, (s) => s.theme);

  onIncrement(): void {
    sharedStore.getState().increment();
  }

  onDecrement(): void {
    sharedStore.getState().decrement();
  }

  setTheme(theme: 'light' | 'dark'): void {
    sharedStore.getState().setTheme(theme);
  }
}
