import { subscribe } from '@stateloom/proxy';
import { settings, getSettingsSnapshot } from '../state/settings.js';

/**
 * Render the proxy settings section.
 * Demonstrates: observable, snapshot, subscribe.
 */
export function renderProxyState(root: HTMLElement): void {
  root.innerHTML = `
    <section>
      <h2>Settings (Proxy + Snapshot)</h2>
      <div>
        <button id="theme-btn">Toggle Theme</button>
        <button id="font-up-btn">Font +</button>
        <button id="font-down-btn">Font -</button>
        <button id="notif-btn">Toggle Notifications</button>
      </div>
      <pre id="settings-display"></pre>
    </section>
  `;

  const displayEl = root.querySelector<HTMLPreElement>('#settings-display');
  if (!displayEl) throw new Error('Missing #settings-display');

  const renderSettings = (): void => {
    const snap = getSettingsSnapshot();
    displayEl.textContent = JSON.stringify(snap, null, 2);
  };

  subscribe(settings, renderSettings);
  renderSettings();

  root.querySelector('#theme-btn')?.addEventListener('click', () => {
    settings.theme = settings.theme === 'light' ? 'dark' : 'light';
  });

  root.querySelector('#font-up-btn')?.addEventListener('click', () => {
    settings.fontSize += 2;
  });

  root.querySelector('#font-down-btn')?.addEventListener('click', () => {
    settings.fontSize -= 2;
  });

  root.querySelector('#notif-btn')?.addEventListener('click', () => {
    settings.notifications = !settings.notifications;
  });
}
