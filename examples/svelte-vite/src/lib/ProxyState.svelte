<script lang="ts">
  import { onDestroy } from 'svelte';
  import { subscribe } from '@stateloom/proxy';
  import {
    settings,
    snapshot,
    toggleTheme,
    setFontSize,
    toggleEmailNotifications,
    togglePushNotifications,
  } from './stores/proxy-state';

  let snap = snapshot(settings);
  const unsub = subscribe(settings, () => {
    snap = snapshot(settings);
  });
  onDestroy(unsub);
</script>

<div class="card">
  <h2>Settings (proxy + snapshot)</h2>
  <div class="settings-grid">
    <div>
      <span>Theme: <strong>{snap.theme}</strong></span>
      <button on:click={toggleTheme}>Toggle Theme</button>
    </div>
    <div>
      <label>
        Font Size: <strong>{snap.fontSize}px</strong>
        <input
          type="range"
          min="10"
          max="24"
          value={snap.fontSize}
          on:input={(e) => setFontSize(Number(e.currentTarget.value))}
        />
      </label>
    </div>
    <div>
      <label>
        <input
          type="checkbox"
          checked={snap.notifications.email}
          on:change={toggleEmailNotifications}
        />
        Email notifications
      </label>
    </div>
    <div>
      <label>
        <input
          type="checkbox"
          checked={snap.notifications.push}
          on:change={togglePushNotifications}
        />
        Push notifications
      </label>
    </div>
  </div>
  <pre class="snapshot">{JSON.stringify(snap, null, 2)}</pre>
</div>
