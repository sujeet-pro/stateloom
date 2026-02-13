import { signal, computed, effect } from '@stateloom/core';

export const count = signal(0);
export const doubled = computed(() => count.get() * 2);

export function increment() {
  count.update((n) => n + 1);
}

export function decrement() {
  count.update((n) => n - 1);
}

export function reset() {
  count.set(0);
}

// Log changes via effect (for demo purposes)
effect(() => {
  console.log('[Counter effect] count =', count.get());
  return undefined;
});
