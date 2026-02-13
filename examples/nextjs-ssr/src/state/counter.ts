import { signal, computed } from '@stateloom/core';

/**
 * Counter state using core signals.
 * Demonstrates: signal, computed, useSignal in React.
 */
export const count = signal(0);
export const doubled = computed(() => count.get() * 2);

export function increment(): void {
  count.update((n) => n + 1);
}

export function decrement(): void {
  count.update((n) => n - 1);
}

export function reset(): void {
  count.set(0);
}
