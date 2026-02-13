import { observable } from '@stateloom/proxy';

/** Proxy-based application settings. */
export const settings = observable({
  theme: 'light' as 'light' | 'dark',
  fontSize: 16,
  notifications: true,
});
