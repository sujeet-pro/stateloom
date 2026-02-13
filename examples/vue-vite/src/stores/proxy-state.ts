import { observable, snapshot, subscribe } from '@stateloom/proxy';

type AppSettings = {
  theme: 'light' | 'dark';
  fontSize: number;
  notifications: {
    email: boolean;
    push: boolean;
  };
};

export const settings = observable<AppSettings>({
  theme: 'light',
  fontSize: 14,
  notifications: {
    email: true,
    push: false,
  },
});

// Subscribe for logging
subscribe(settings, () => {
  const snap = snapshot(settings);
  console.log('[Proxy] settings changed:', snap);
});

export function toggleTheme() {
  settings.theme = settings.theme === 'light' ? 'dark' : 'light';
}

export function setFontSize(size: number) {
  settings.fontSize = size;
}

export function toggleEmailNotifications() {
  settings.notifications.email = !settings.notifications.email;
}

export function togglePushNotifications() {
  settings.notifications.push = !settings.notifications.push;
}

export { snapshot };
