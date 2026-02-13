import {
  Component,
  type WritableSignal,
  signal as angularSignal,
  inject,
  DestroyRef,
} from '@angular/core';
import { subscribe } from '@stateloom/proxy';
import { settings, getSettingsSnapshot } from '../../state/settings.js';

/**
 * Settings component demonstrating the proxy paradigm:
 * - `observable`: deeply-proxied mutable state
 * - `snapshot`: immutable, structurally-shared snapshots
 * - `subscribe`: low-level mutation listener
 * - Direct property mutation (no .set() needed)
 */
@Component({
  selector: 'app-proxy-settings',
  standalone: true,
  template: `
    <section>
      <h2>Settings (Proxy Paradigm)</h2>
      <p><em>Direct mutation via proxy — no .set() calls needed.</em></p>

      <div>
        <label
          >Theme:
          <select [value]="snap().theme" (change)="onThemeChange($event)">
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </div>

      <div>
        <label
          >Font Size:
          <input
            type="range"
            min="12"
            max="24"
            [value]="snap().fontSize"
            (input)="onFontSizeChange($event)"
          />
          {{ snap().fontSize }}px
        </label>
      </div>

      <div>
        <label>
          <input
            type="checkbox"
            [checked]="snap().notifications"
            (change)="onNotificationsChange($event)"
          />
          Notifications
        </label>
      </div>

      <div>
        <label
          >Locale:
          <select [value]="snap().locale" (change)="onLocaleChange($event)">
            <option value="en">English</option>
            <option value="es">Spanish</option>
            <option value="fr">French</option>
            <option value="de">German</option>
          </select>
        </label>
      </div>

      <p><strong>Current snapshot:</strong></p>
      <pre>{{ snapshotJson() }}</pre>
    </section>
  `,
})
export class ProxySettingsComponent {
  private readonly destroyRef = inject(DestroyRef);

  /** Angular signal holding the current snapshot. */
  readonly snap: WritableSignal<ReturnType<typeof getSettingsSnapshot>> =
    angularSignal(getSettingsSnapshot());

  /** JSON representation for display. */
  readonly snapshotJson: WritableSignal<string> = angularSignal(
    JSON.stringify(getSettingsSnapshot(), null, 2),
  );

  constructor() {
    // Subscribe to proxy mutations and update the Angular signal
    const unsub = subscribe(settings, () => {
      const next = getSettingsSnapshot();
      this.snap.set(next);
      this.snapshotJson.set(JSON.stringify(next, null, 2));
    });

    this.destroyRef.onDestroy(unsub);
  }

  onThemeChange(event: Event): void {
    settings.theme = (event.target as HTMLSelectElement).value as 'light' | 'dark';
  }

  onFontSizeChange(event: Event): void {
    settings.fontSize = Number((event.target as HTMLInputElement).value);
  }

  onNotificationsChange(event: Event): void {
    settings.notifications = (event.target as HTMLInputElement).checked;
  }

  onLocaleChange(event: Event): void {
    settings.locale = (event.target as HTMLSelectElement).value as 'en' | 'es' | 'fr' | 'de';
  }
}
