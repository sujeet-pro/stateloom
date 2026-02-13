import { useSnapshot } from '@stateloom/react/proxy';
import { settings } from '../state/settings.js';

/**
 * Settings component demonstrating useSnapshot with observable proxy.
 */
export function ProxyState() {
  const snap = useSnapshot(settings);

  return (
    <section>
      <h2>Settings (useSnapshot + Observable Proxy)</h2>
      <div>
        <button
          onClick={() => {
            settings.theme = settings.theme === 'light' ? 'dark' : 'light';
          }}
        >
          Toggle Theme
        </button>
        <button
          onClick={() => {
            settings.fontSize += 2;
          }}
        >
          Font +
        </button>
        <button
          onClick={() => {
            settings.fontSize -= 2;
          }}
        >
          Font -
        </button>
        <button
          onClick={() => {
            settings.notifications = !settings.notifications;
          }}
        >
          Toggle Notifications
        </button>
      </div>
      <pre>{JSON.stringify(snap, null, 2)}</pre>
    </section>
  );
}
