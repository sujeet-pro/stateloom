import { signal, computed, effect } from '@stateloom/core';
import { toReadable, toWritable } from '@stateloom/svelte';

export const count = signal(0);
export const doubled = computed(() => count.get() * 2);

// Svelte store bridges for $-syntax
export const count$ = toWritable(count);
export const doubled$ = toReadable(doubled);

export function increment() {
  count.update((n) => n + 1);
}

export function decrement() {
  count.update((n) => n - 1);
}

export function reset() {
  count.set(0);
}

effect(() => {
  console.log('[Counter effect] count =', count.get());
  return undefined;
});
