import { createSignal, onCleanup } from 'solid-js';
import {
  settings,
  snapshot,
  toggleTheme,
  setFontSize,
  toggleEmailNotifications,
  togglePushNotifications,
} from '../stores/proxy-state';
import { subscribe } from '@stateloom/proxy';

export function ProxyState() {
  const [snap, setSnap] = createSignal(snapshot(settings));

  const unsub = subscribe(settings, () => {
    setSnap(snapshot(settings));
  });
  onCleanup(unsub);

  return (
    <div class="card">
      <h2>Settings (proxy + snapshot)</h2>
      <div class="settings-grid">
        <div>
          <label>
            Theme: <strong>{snap().theme}</strong>
          </label>
          <button onClick={toggleTheme}>Toggle Theme</button>
        </div>
        <div>
          <label>
            Font Size: <strong>{snap().fontSize}px</strong>
          </label>
          <input
            type="range"
            min="10"
            max="24"
            value={snap().fontSize}
            onInput={(e) => {
              setFontSize(Number(e.currentTarget.value));
            }}
          />
        </div>
        <div>
          <label>
            <input
              type="checkbox"
              checked={snap().notifications.email}
              onChange={toggleEmailNotifications}
            />
            Email notifications
          </label>
        </div>
        <div>
          <label>
            <input
              type="checkbox"
              checked={snap().notifications.push}
              onChange={togglePushNotifications}
            />
            Push notifications
          </label>
        </div>
      </div>
      <pre class="snapshot">{JSON.stringify(snap(), null, 2)}</pre>
    </div>
  );
}
