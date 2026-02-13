import { signal, computed } from '@stateloom/core';

/** Counter signal with derived computed values. */
export const count = signal(0);
export const doubled = computed(() => count.get() * 2);
