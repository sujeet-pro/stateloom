import type { FlushOptions } from './types.js';

/** Flush a single microtask round. */
function flushOnce(): Promise<void> {
  return new Promise<void>((resolve) => {
    queueMicrotask(resolve);
  });
}

/**
 * Flush microtask-scheduled effects.
 *
 * Creates a microtask chain to allow pending microtask-scheduled
 * effects to execute. Use `rounds` for cascading async scenarios
 * where effects schedule further effects.
 *
 * @param options - Flush options.
 * @returns A promise that resolves after all rounds complete.
 *
 * @example
 * ```typescript
 * import { flushEffects } from '@stateloom/testing';
 *
 * // Flush one round of microtask effects
 * await flushEffects();
 *
 * // Flush multiple rounds for cascading effects
 * await flushEffects({ rounds: 3 });
 * ```
 *
 * @remarks
 * - Signal `set()` effects in `@stateloom/core` run synchronously within
 *   a batch, so `flushEffects()` is mainly needed for edge cases or
 *   future async scheduling.
 * - Each round queues a new microtask via `queueMicrotask`.
 * - Calling with `rounds: 0` resolves immediately.
 */
export async function flushEffects(options?: FlushOptions): Promise<void> {
  const rounds = options?.rounds ?? 1;
  for (let i = 0; i < rounds; i++) {
    await flushOnce();
  }
}
