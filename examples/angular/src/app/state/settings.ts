import { observable, snapshot } from '@stateloom/proxy';

/** Application settings using the proxy paradigm. */
export const settings = observable({
  theme: 'light' as 'light' | 'dark',
  fontSize: 16,
  notifications: true,
  locale: 'en' as 'en' | 'es' | 'fr' | 'de',
});

export function getSettingsSnapshot(): {
  readonly theme: 'light' | 'dark';
  readonly fontSize: number;
  readonly notifications: boolean;
  readonly locale: 'en' | 'es' | 'fr' | 'de';
} {
  return snapshot(settings);
}
