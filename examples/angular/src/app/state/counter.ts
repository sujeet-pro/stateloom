import { signal, computed } from '@stateloom/core';

/**
 * Counter state using core signals.
 * Demonstrates: signal, computed, toAngularSignal, toObservable.
 */
export const count = signal(0);
export const doubled = computed(() => count.get() * 2);

export function increment(): void {
  count.set(count.get() + 1);
}

export function decrement(): void {
  count.set(count.get() - 1);
}

export function reset(): void {
  count.set(0);
}
