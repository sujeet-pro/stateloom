import { describe, it, expect, vi } from 'vitest';
import { expectTypeOf } from 'vitest';
import { createStore } from '@stateloom/store';
import type { Middleware } from '@stateloom/store';
import { telemetry } from '../src/index.js';
import type {
  TelemetryMiddleware,
  StateChangeMetadata,
  InitMetadata,
  SubscriptionMetadata,
  ErrorContext,
} from '../src/index.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type CounterState = {
  count: number;
  name: string;
  increment: () => void;
  setName: (name: string) => void;
};

function createCounterStore(middleware: Middleware<CounterState>[]) {
  return createStore<CounterState>(
    (set) => ({
      count: 0,
      name: 'default',
      increment: () => {
        set((s) => ({ count: s.count + 1 }));
      },
      setName: (name: string) => {
        set({ name });
      },
    }),
    { middleware },
  );
}

/** Safely extract a mock call's argument, throwing if the call or arg is missing. */
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
function mockCallArg<T>(
  mock: { mock: { calls: unknown[][] } },
  callIndex: number,
  argIndex: number,
): T {
  const call = mock.mock.calls[callIndex];
  if (call === undefined) {
    throw new Error(`Expected mock call at index ${String(callIndex)} but it was not recorded`);
  }
  const arg = call[argIndex];
  if (arg === undefined) {
    throw new Error(
      `Expected argument at index ${String(argIndex)} in mock call ${String(callIndex)} but it was undefined`,
    );
  }
  return arg as T;
}

/** Safely extract the last mock call's argument. */
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
function lastMockCallArg<T>(mock: { mock: { calls: unknown[][] } }, argIndex: number): T {
  const calls = mock.mock.calls;
  if (calls.length === 0) {
    throw new Error('Expected at least one mock call but none were recorded');
  }
  return mockCallArg<T>(mock, calls.length - 1, argIndex);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('telemetry', () => {
  // --- Factory basics ---

  it('has name "telemetry"', () => {
    const t = telemetry();
    expect(t.name).toBe('telemetry');
  });

  it('works without options', () => {
    const t = telemetry<CounterState>();
    const store = createCounterStore([t]);

    store.getState().increment();
    expect(store.getState().count).toBe(1);
  });

  it('defaults to enabled', () => {
    const t = telemetry<CounterState>();
    expect(t.isEnabled()).toBe(true);
  });

  // --- onStateChange ---

  describe('onStateChange', () => {
    it('fires after each state change', () => {
      const onChange = vi.fn();
      const t = telemetry<CounterState>({ onStateChange: onChange });
      const store = createCounterStore([t]);

      store.getState().increment();

      expect(onChange).toHaveBeenCalledOnce();
    });

    it('provides correct prevState and nextState', () => {
      const onChange = vi.fn();
      const t = telemetry<CounterState>({ onStateChange: onChange });
      const store = createCounterStore([t]);

      store.getState().increment();

      const meta = mockCallArg<StateChangeMetadata<CounterState>>(onChange, 0, 0);
      expect(meta.prevState.count).toBe(0);
      expect(meta.nextState.count).toBe(1);
    });

    it('includes the partial that was applied', () => {
      const onChange = vi.fn();
      const t = telemetry<CounterState>({ onStateChange: onChange });
      const store = createCounterStore([t]);

      store.getState().setName('hello');

      const meta = mockCallArg<StateChangeMetadata<CounterState>>(onChange, 0, 0);
      expect(meta.partial).toEqual({ name: 'hello' });
    });

    it('increments changeCount on each call', () => {
      const onChange = vi.fn();
      const t = telemetry<CounterState>({ onStateChange: onChange });
      const store = createCounterStore([t]);

      store.getState().increment();
      store.getState().increment();
      store.getState().increment();

      expect(mockCallArg<StateChangeMetadata<CounterState>>(onChange, 0, 0).changeCount).toBe(1);
      expect(mockCallArg<StateChangeMetadata<CounterState>>(onChange, 1, 0).changeCount).toBe(2);
      expect(mockCallArg<StateChangeMetadata<CounterState>>(onChange, 2, 0).changeCount).toBe(3);
    });

    it('includes name "telemetry" in metadata', () => {
      const onChange = vi.fn();
      const t = telemetry<CounterState>({ onStateChange: onChange });
      const store = createCounterStore([t]);

      store.getState().increment();

      expect(mockCallArg<StateChangeMetadata<CounterState>>(onChange, 0, 0).name).toBe('telemetry');
    });

    it('includes a valid ISO timestamp', () => {
      const onChange = vi.fn();
      const t = telemetry<CounterState>({ onStateChange: onChange });
      const store = createCounterStore([t]);

      store.getState().increment();

      const timestamp = mockCallArg<StateChangeMetadata<CounterState>>(onChange, 0, 0).timestamp;
      expect(() => new Date(timestamp)).not.toThrow();
      expect(new Date(timestamp).toISOString()).toBe(timestamp);
    });

    it('includes durationMs as a non-negative number', () => {
      const onChange = vi.fn();
      const t = telemetry<CounterState>({ onStateChange: onChange });
      const store = createCounterStore([t]);

      store.getState().increment();

      const durationMs = mockCallArg<StateChangeMetadata<CounterState>>(onChange, 0, 0).durationMs;
      expect(typeof durationMs).toBe('number');
      expect(durationMs).toBeGreaterThanOrEqual(0);
    });

    it('does not fire when no onStateChange callback is provided', () => {
      const t = telemetry<CounterState>();
      const store = createCounterStore([t]);

      // Should not throw
      store.getState().increment();
      expect(store.getState().count).toBe(1);
    });
  });

  // --- onError ---

  describe('onError', () => {
    it('catches errors from onStateChange', () => {
      const onError = vi.fn();
      const t = telemetry<CounterState>({
        onStateChange: () => {
          throw new Error('callback error');
        },
        onError,
      });
      const store = createCounterStore([t]);

      store.getState().increment();

      expect(onError).toHaveBeenCalledOnce();
      const ctx = mockCallArg<ErrorContext<CounterState>>(onError, 0, 0);
      expect(ctx.source).toBe('onStateChange');
      // SAFETY: We just threw `new Error(...)` above, so ctx.error is an Error instance
      expect((ctx.error as Error).message).toBe('callback error');
      expect(ctx.state).toBeDefined();
      if (ctx.state !== undefined) {
        expect(ctx.state.count).toBe(1);
      }
    });

    it('catches errors from onInit', () => {
      const onError = vi.fn();
      const t = telemetry<CounterState>({
        onInit: () => {
          throw new Error('init error');
        },
        onError,
      });
      createCounterStore([t]);

      expect(onError).toHaveBeenCalledOnce();
      expect(mockCallArg<ErrorContext<CounterState>>(onError, 0, 0).source).toBe('onInit');
    });

    it('catches errors from onSubscribe', () => {
      const onError = vi.fn();
      const t = telemetry<CounterState>({
        onSubscribe: () => {
          throw new Error('subscribe error');
        },
        onError,
      });
      const store = createCounterStore([t]);

      store.subscribe(() => {
        /* noop */
      });

      expect(onError).toHaveBeenCalledOnce();
      expect(mockCallArg<ErrorContext<CounterState>>(onError, 0, 0).source).toBe('onSubscribe');
    });

    it('catches errors from filter', () => {
      const onError = vi.fn();
      const t = telemetry<CounterState>({
        filter: () => {
          throw new Error('filter error');
        },
        onStateChange: vi.fn(),
        onError,
      });
      const store = createCounterStore([t]);

      store.getState().increment();

      expect(onError).toHaveBeenCalledOnce();
      expect(mockCallArg<ErrorContext<CounterState>>(onError, 0, 0).source).toBe('filter');
    });

    it('swallows errors when onError itself throws', () => {
      const t = telemetry<CounterState>({
        onStateChange: () => {
          throw new Error('callback error');
        },
        onError: () => {
          throw new Error('onError also throws');
        },
      });
      const store = createCounterStore([t]);

      // Must not throw — telemetry should never crash the app
      expect(() => {
        store.getState().increment();
      }).not.toThrow();
      expect(store.getState().count).toBe(1);
    });

    it('never blocks state updates even when callbacks throw', () => {
      const t = telemetry<CounterState>({
        onStateChange: () => {
          throw new Error('explosion');
        },
      });
      const store = createCounterStore([t]);

      store.getState().increment();
      store.getState().increment();

      expect(store.getState().count).toBe(2);
    });
  });

  // --- onInit ---

  describe('onInit', () => {
    it('fires with the initial state', () => {
      const onInit = vi.fn();
      const t = telemetry<CounterState>({ onInit });
      createCounterStore([t]);

      expect(onInit).toHaveBeenCalledOnce();
      const initialState = mockCallArg<CounterState>(onInit, 0, 0);
      const metadata = mockCallArg<InitMetadata>(onInit, 0, 1);
      expect(initialState.count).toBe(0);
      expect(initialState.name).toBe('default');
      expect(metadata.name).toBe('telemetry');
      expect(new Date(metadata.timestamp).toISOString()).toBe(metadata.timestamp);
    });

    it('does not fire when disabled', () => {
      const onInit = vi.fn();
      const t = telemetry<CounterState>({ onInit });
      t.setEnabled(false);
      createCounterStore([t]);

      expect(onInit).not.toHaveBeenCalled();
    });

    it('does not fire when onInit is not provided', () => {
      const t = telemetry<CounterState>();
      // Should not throw
      expect(() => createCounterStore([t])).not.toThrow();
    });
  });

  // --- filter ---

  describe('filter', () => {
    it('skips onStateChange when filter returns false', () => {
      const onChange = vi.fn();
      const t = telemetry<CounterState>({
        filter: () => false,
        onStateChange: onChange,
      });
      const store = createCounterStore([t]);

      store.getState().increment();
      store.getState().increment();

      expect(onChange).not.toHaveBeenCalled();
    });

    it('fires onStateChange when filter returns true', () => {
      const onChange = vi.fn();
      const t = telemetry<CounterState>({
        filter: () => true,
        onStateChange: onChange,
      });
      const store = createCounterStore([t]);

      store.getState().increment();

      expect(onChange).toHaveBeenCalledOnce();
    });

    it('receives prevState, nextState, and partial', () => {
      const filterFn = vi.fn(() => true);
      const t = telemetry<CounterState>({
        filter: filterFn,
        onStateChange: vi.fn(),
      });
      const store = createCounterStore([t]);

      store.getState().increment();

      expect(filterFn).toHaveBeenCalledOnce();
      const prev = mockCallArg<CounterState>(filterFn, 0, 0);
      const next = mockCallArg<CounterState>(filterFn, 0, 1);
      const partial = mockCallArg<Partial<CounterState>>(filterFn, 0, 2);
      expect(prev.count).toBe(0);
      expect(next.count).toBe(1);
      expect(partial).toEqual({ count: 1 });
    });

    it('changeCount still increments when filter returns false', () => {
      const onChange = vi.fn();
      let callIndex = 0;
      const t = telemetry<CounterState>({
        filter: () => {
          callIndex += 1;
          // Allow only the 3rd call
          return callIndex === 3;
        },
        onStateChange: onChange,
      });
      const store = createCounterStore([t]);

      store.getState().increment(); // filtered out (1)
      store.getState().increment(); // filtered out (2)
      store.getState().increment(); // passes (3)

      expect(onChange).toHaveBeenCalledOnce();
      expect(mockCallArg<StateChangeMetadata<CounterState>>(onChange, 0, 0).changeCount).toBe(3);
    });
  });

  // --- onSubscribe ---

  describe('onSubscribe', () => {
    it('fires when a subscription is added', () => {
      const onSubscribe = vi.fn();
      const t = telemetry<CounterState>({ onSubscribe });
      const store = createCounterStore([t]);

      store.subscribe(() => {
        /* noop */
      });

      expect(onSubscribe).toHaveBeenCalledOnce();
    });

    it('tracks totalSubscriptions count', () => {
      const onSubscribe = vi.fn();
      const t = telemetry<CounterState>({ onSubscribe });
      const store = createCounterStore([t]);

      store.subscribe(() => {
        /* noop */
      });
      store.subscribe(() => {
        /* noop */
      });
      store.subscribe(() => {
        /* noop */
      });

      const counts = onSubscribe.mock.calls.map(
        (_call: unknown[], index: number) =>
          mockCallArg<SubscriptionMetadata>(onSubscribe, index, 0).totalSubscriptions,
      );
      expect(counts).toEqual([1, 2, 3]);
    });

    it('includes valid metadata', () => {
      const onSubscribe = vi.fn();
      const t = telemetry<CounterState>({ onSubscribe });
      const store = createCounterStore([t]);

      store.subscribe(() => {
        /* noop */
      });

      const meta = mockCallArg<SubscriptionMetadata>(onSubscribe, 0, 0);
      expect(meta.name).toBe('telemetry');
      expect(new Date(meta.timestamp).toISOString()).toBe(meta.timestamp);
    });

    it('does not fire when disabled', () => {
      const onSubscribe = vi.fn();
      const t = telemetry<CounterState>({ onSubscribe });
      t.setEnabled(false);
      const store = createCounterStore([t]);

      store.subscribe(() => {
        /* noop */
      });

      expect(onSubscribe).not.toHaveBeenCalled();
    });

    it('returns the original listener unchanged', () => {
      const t = telemetry<CounterState>();
      const store = createCounterStore([t]);

      const listener = vi.fn();
      store.subscribe(listener);

      store.getState().increment();
      expect(listener).toHaveBeenCalledOnce();
    });
  });

  // --- Enable/disable toggle ---

  describe('setEnabled / isEnabled', () => {
    it('setEnabled(false) disables telemetry', () => {
      const onChange = vi.fn();
      const t = telemetry<CounterState>({ onStateChange: onChange });
      const store = createCounterStore([t]);

      t.setEnabled(false);
      expect(t.isEnabled()).toBe(false);

      store.getState().increment();

      expect(onChange).not.toHaveBeenCalled();
    });

    it('setEnabled(true) re-enables telemetry', () => {
      const onChange = vi.fn();
      const t = telemetry<CounterState>({ onStateChange: onChange });
      const store = createCounterStore([t]);

      t.setEnabled(false);
      store.getState().increment(); // silent
      t.setEnabled(true);
      store.getState().increment(); // fires

      expect(onChange).toHaveBeenCalledOnce();
    });

    it('next() is always called even when disabled', () => {
      const t = telemetry<CounterState>();
      t.setEnabled(false);
      const store = createCounterStore([t]);

      store.getState().increment();
      store.getState().increment();

      expect(store.getState().count).toBe(2);
    });

    it('changeCount continues to increment when disabled', () => {
      const onChange = vi.fn();
      const t = telemetry<CounterState>({ onStateChange: onChange });
      const store = createCounterStore([t]);

      t.setEnabled(false);
      store.getState().increment(); // count=1, changeCount=1
      store.getState().increment(); // count=2, changeCount=2
      t.setEnabled(true);
      store.getState().increment(); // count=3, changeCount=3

      expect(onChange).toHaveBeenCalledOnce();
      expect(mockCallArg<StateChangeMetadata<CounterState>>(onChange, 0, 0).changeCount).toBe(3);
    });

    it('totalSubscriptions continues when disabled', () => {
      const onSubscribe = vi.fn();
      const t = telemetry<CounterState>({ onSubscribe });
      const store = createCounterStore([t]);

      t.setEnabled(false);
      store.subscribe(() => {
        /* noop */
      }); // totalSubscriptions=1, silent
      t.setEnabled(true);
      store.subscribe(() => {
        /* noop */
      }); // totalSubscriptions=2, fires

      expect(onSubscribe).toHaveBeenCalledOnce();
      expect(mockCallArg<SubscriptionMetadata>(onSubscribe, 0, 0).totalSubscriptions).toBe(2);
    });
  });

  // --- Duration measurement ---

  describe('duration measurement', () => {
    it('uses performance.now() for sub-millisecond timing', () => {
      const originalPerformance = globalThis.performance;
      let callCount = 0;
      const mockPerformance = {
        ...originalPerformance,
        now: vi.fn(() => {
          callCount += 1;
          return callCount === 1 ? 100.5 : 105.75;
        }),
      };
      vi.stubGlobal('performance', mockPerformance);

      try {
        const onChange = vi.fn();
        const t = telemetry<CounterState>({ onStateChange: onChange });
        const store = createCounterStore([t]);

        store.getState().increment();

        const durationMs = mockCallArg<StateChangeMetadata<CounterState>>(
          onChange,
          0,
          0,
        ).durationMs;
        expect(durationMs).toBeCloseTo(5.25, 1);
      } finally {
        vi.stubGlobal('performance', originalPerformance);
      }
    });

    it('falls back to Date.now() when performance is unavailable', () => {
      const originalPerformance = globalThis.performance;
      vi.stubGlobal('performance', undefined);

      try {
        const onChange = vi.fn();
        const t = telemetry<CounterState>({ onStateChange: onChange });
        const store = createCounterStore([t]);

        store.getState().increment();

        const durationMs = mockCallArg<StateChangeMetadata<CounterState>>(
          onChange,
          0,
          0,
        ).durationMs;
        expect(typeof durationMs).toBe('number');
        expect(durationMs).toBeGreaterThanOrEqual(0);
      } finally {
        vi.stubGlobal('performance', originalPerformance);
      }
    });
  });

  // --- Destroy/cleanup ---

  describe('destroy', () => {
    it('resets changeCount after destroy', () => {
      const onChange = vi.fn();
      const t = telemetry<CounterState>({ onStateChange: onChange });
      const store = createCounterStore([t]);

      store.getState().increment(); // changeCount=1
      store.getState().increment(); // changeCount=2
      store.destroy();

      // Create a new store with the same middleware instance
      const store2 = createCounterStore([t]);
      store2.getState().increment(); // changeCount should be 1

      expect(lastMockCallArg<StateChangeMetadata<CounterState>>(onChange, 0).changeCount).toBe(1);
    });

    it('resets totalSubscriptions after destroy', () => {
      const onSubscribe = vi.fn();
      const t = telemetry<CounterState>({ onSubscribe });
      const store = createCounterStore([t]);

      store.subscribe(() => {
        /* noop */
      }); // totalSubscriptions=1
      store.destroy();

      const store2 = createCounterStore([t]);
      store2.subscribe(() => {
        /* noop */
      }); // totalSubscriptions should be 1

      expect(lastMockCallArg<SubscriptionMetadata>(onSubscribe, 0).totalSubscriptions).toBe(1);
    });
  });

  // --- Type compatibility ---

  describe('type compatibility', () => {
    it('is structurally compatible with Middleware<T>', () => {
      const t = telemetry<CounterState>();
      expectTypeOf(t).toExtend<Middleware<CounterState>>();
    });

    it('returns TelemetryMiddleware<T>', () => {
      const t = telemetry<CounterState>();
      expectTypeOf(t).toEqualTypeOf<TelemetryMiddleware<CounterState>>();
    });

    it('StateChangeMetadata has correct shape', () => {
      expectTypeOf<StateChangeMetadata<CounterState>>().toHaveProperty('prevState');
      expectTypeOf<StateChangeMetadata<CounterState>>().toHaveProperty('nextState');
      expectTypeOf<StateChangeMetadata<CounterState>>().toHaveProperty('durationMs');
      expectTypeOf<StateChangeMetadata<CounterState>>().toHaveProperty('changeCount');
      expectTypeOf<StateChangeMetadata<CounterState>>().toHaveProperty('timestamp');
      expectTypeOf<StateChangeMetadata<CounterState>>().toHaveProperty('partial');
      expectTypeOf<StateChangeMetadata<CounterState>>().toHaveProperty('name');
    });
  });

  // --- Middleware interop ---

  describe('middleware interop', () => {
    it('works alongside other middleware', () => {
      const log: { prev: number; next: number }[] = [];

      const logger: Middleware<CounterState> = {
        name: 'logger',
        onSet: (api, next, partial) => {
          const prev = api.getState().count;
          next(partial);
          const nextCount = api.getState().count;
          log.push({ prev, next: nextCount });
        },
      };

      const onChange = vi.fn();
      const t = telemetry<CounterState>({ onStateChange: onChange });

      const store = createCounterStore([t, logger]);

      store.getState().increment();

      expect(log).toEqual([{ prev: 0, next: 1 }]);
      expect(onChange).toHaveBeenCalledOnce();
    });

    it('does not interfere with other middleware state updates', () => {
      const doubler: Middleware<CounterState> = {
        name: 'doubler',
        onSet: (api, next, partial) => {
          next(partial);
          if (typeof partial.count === 'number') {
            next({ count: api.getState().count * 2 });
          }
        },
      };

      const onChange = vi.fn();
      const t = telemetry<CounterState>({ onStateChange: onChange });

      const store = createCounterStore([t, doubler]);

      store.getState().increment();

      // Doubler causes two next() calls, telemetry sees the first
      expect(store.getState().count).toBe(2);
    });
  });
});
