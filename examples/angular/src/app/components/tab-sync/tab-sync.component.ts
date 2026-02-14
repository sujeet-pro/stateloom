import { Component, type Signal as AngularSignal } from '@angular/core';
import { injectStore } from '@stateloom/angular';
import { sharedStore } from '../../state/tab-sync.js';
import { CodeBlockComponent } from '../code-block/code-block.component';
import { CODE_SNIPPETS } from '../../code-snippets';

/**
 * Tab sync component demonstrating:
 * - `broadcast` middleware for cross-tab state synchronization
 * - `injectStore` with selectors to read synced state
 * - Open this page in multiple browser tabs to see changes sync
 */
@Component({
  selector: 'app-tab-sync',
  standalone: true,
  imports: [CodeBlockComponent],
  template: `
    <div class="sl-page-header">
      <h1>Tab Sync</h1>
      <p>Synchronize state across browser tabs with BroadcastChannel.</p>
      <div class="sl-badges">
        <span class="sl-badge">&#64;stateloom/tab-sync</span>
        <span class="sl-badge">&#64;stateloom/angular</span>
      </div>
    </div>

    <div class="sl-demo-card">
      <h2>Live Demo</h2>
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
    </div>

    <app-code-block title="State — state/tab-sync.ts" [code]="snippets.tabSyncState" />
    <app-code-block title="Component — tab-sync.component.ts" [code]="snippets.tabSyncComponent" />

    <div class="sl-info-box">
      <h3>How it works</h3>
      <ul>
        <li>
          <code>broadcast()</code> middleware uses the BroadcastChannel API to sync state across
          tabs.
        </li>
        <li>
          The <code>filter</code> option selects which state slices to broadcast (excluding
          functions).
        </li>
        <li>
          <code>conflictResolution: 'last-write-wins'</code> resolves concurrent updates from
          multiple tabs.
        </li>
        <li>Changes are propagated instantly — open two tabs to see real-time synchronization.</li>
      </ul>
    </div>

    <div class="sl-try-box">
      <h3>Try it</h3>
      <p>
        Open this page in a second browser tab, then click the buttons. Both tabs will stay in sync.
      </p>
    </div>
  `,
})
export class TabSyncComponent {
  readonly snippets = CODE_SNIPPETS;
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
