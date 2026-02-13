import { describe, it, expect } from 'vitest';

import { flushEffects } from '../src/index.js';

describe('flushEffects', () => {
  it('resolves after one microtask round by default', async () => {
    let flushed = false;
    queueMicrotask(() => {
      flushed = true;
    });

    await flushEffects();
    expect(flushed).toBe(true);
  });

  it('flushes multiple rounds', async () => {
    let round1 = false;
    let round2 = false;

    queueMicrotask(() => {
      round1 = true;
      queueMicrotask(() => {
        round2 = true;
      });
    });

    await flushEffects({ rounds: 2 });
    expect(round1).toBe(true);
    expect(round2).toBe(true);
  });

  it('resolves without error when rounds is 0', async () => {
    // rounds: 0 skips the flush loop entirely — still resolves
    await flushEffects({ rounds: 0 });
  });

  it('is a no-op when there are no pending microtasks', async () => {
    // Should resolve without errors
    await flushEffects();
    await flushEffects({ rounds: 3 });
  });

  it('handles deeply chained microtasks', async () => {
    let depth = 0;

    queueMicrotask(() => {
      depth = 1;
      queueMicrotask(() => {
        depth = 2;
        queueMicrotask(() => {
          depth = 3;
        });
      });
    });

    await flushEffects({ rounds: 3 });
    expect(depth).toBe(3);
  });
});
