<script setup lang="ts">
import { ref, watchEffect } from 'vue';
import {
  settings,
  snapshot,
  toggleTheme,
  setFontSize,
  toggleEmailNotifications,
  togglePushNotifications,
} from '../stores/proxy-state';
import { subscribe } from '@stateloom/proxy';

// Bridge proxy state to Vue reactivity using subscribe + snapshot
const snap = ref(snapshot(settings));
subscribe(settings, () => {
  snap.value = snapshot(settings);
});
</script>

<template>
  <div class="card">
    <h2>Settings (proxy + snapshot)</h2>
    <div class="settings-grid">
      <div>
        <label
          >Theme: <strong>{{ snap.theme }}</strong></label
        >
        <button @click="toggleTheme">Toggle Theme</button>
      </div>
      <div>
        <label
          >Font Size: <strong>{{ snap.fontSize }}px</strong></label
        >
        <input
          type="range"
          min="10"
          max="24"
          :value="snap.fontSize"
          @input="setFontSize(Number(($event.target as HTMLInputElement).value))"
        />
      </div>
      <div>
        <label>
          <input
            type="checkbox"
            :checked="snap.notifications.email"
            @change="toggleEmailNotifications"
          />
          Email notifications
        </label>
      </div>
      <div>
        <label>
          <input
            type="checkbox"
            :checked="snap.notifications.push"
            @change="togglePushNotifications"
          />
          Push notifications
        </label>
      </div>
    </div>
    <pre class="snapshot">{{ JSON.stringify(snap, null, 2) }}</pre>
  </div>
</template>
