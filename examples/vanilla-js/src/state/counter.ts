import { signal, computed, batch } from '@stateloom/core';

/** A simple counter using core signals and computed. */
export const count = signal(0);
export const doubled = computed(() => count.get() * 2);
export const quadrupled = computed(() => doubled.get() * 2);

export function increment(): void {
  count.set(count.get() + 1);
}

export function decrement(): void {
  count.set(count.get() - 1);
}

export function reset(): void {
  count.set(0);
}

export function incrementBy(n: number): void {
  batch(() => {
    for (let i = 0; i < n; i++) {
      count.set(count.get() + 1);
    }
  });
}
