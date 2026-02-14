import { writable } from 'svelte/store';

function getHash(): string {
  const hash = window.location.hash.slice(1) || '/';
  return hash;
}

export const currentRoute = writable(getHash());

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => {
    currentRoute.set(getHash());
  });
}

export function navigate(path: string): void {
  window.location.hash = path;
}

export function isActive(route: string, current: string): boolean {
  if (route === '/') return current === '/';
  return current.startsWith(route);
}
