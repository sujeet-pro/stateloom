import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createStore } from '@stateloom/store';

// Set up Angular mocks
type MockWritableSignal<T> = {
  (): T;
  set: (value: T) => void;
  update: (fn: (value: T) => T) => void;
  asReadonly: () => () => T;
  _value: T;
};

function createMockWritableSignal<T>(initial: T): MockWritableSignal<T> {
  let value = initial;
  // SAFETY: We're constructing a mock object by assigning properties to a function.
  // The cast is needed because TypeScript can't infer the full mock shape from a bare arrow function.
  const sig = (() => value) as MockWritableSignal<T>;
  sig._value = value;
  sig.set = (v: T) => {
    value = v;
    sig._value = v;
  };
  sig.update = (fn: (v: T) => T) => {
    value = fn(value);
    sig._value = value;
  };
  sig.asReadonly = () => {
    const readonlySig = () => value;
    return readonlySig;
  };
  return sig;
}

let mockDestroyFns: (() => void)[] = [];
const mockDestroyRef = {
  onDestroy: vi.fn((fn: () => void) => {
    mockDestroyFns.push(fn);
  }),
};

const mockSignalFn = vi.fn((initial: unknown, _options?: unknown) =>
  createMockWritableSignal(initial),
);

vi.mock('@angular/core', () => ({
  signal: mockSignalFn,
  inject: vi.fn(() => mockDestroyRef),
  // eslint-disable-next-line @typescript-eslint/no-extraneous-class
  DestroyRef: class {},
}));

const { injectStore } = await import('../src/inject-store.js');

type CounterState = {
  count: number;
  name: string;
  increment: () => void;
};

function createCounterStore() {
  return createStore<CounterState>((set) => ({
    count: 0,
    name: 'test',
    increment: () => {
      set((s) => ({ count: s.count + 1 }));
    },
  }));
}

describe('injectStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDestroyFns = [];
    mockSignalFn.mockImplementation((initial: unknown, _options?: unknown) =>
      createMockWritableSignal(initial),
    );
    mockDestroyRef.onDestroy.mockImplementation((fn: () => void) => {
      mockDestroyFns.push(fn);
    });
  });

  describe('without selector', () => {
    it('initializes with the current store state', () => {
      const store = createCounterStore();
      injectStore(store);

      expect(mockSignalFn).toHaveBeenCalledTimes(1);
      // SAFETY: We just called injectStore above, so mock.calls[0] is defined.
      // The value is typed as unknown from the mock; we know it's CounterState from context.
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      const initialArg = mockSignalFn.mock.calls[0]![0] as CounterState;
      expect(initialArg.count).toBe(0);
      expect(initialArg.name).toBe('test');
    });

    it('updates Angular signal on state change', () => {
      const store = createCounterStore();
      injectStore(store);

      // SAFETY: injectStore was just called, so results[0] exists. The mock returns MockWritableSignal.
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      const angularSig = mockSignalFn.mock.results[0]!.value as MockWritableSignal<CounterState>;

      store.getState().increment();
      expect(angularSig._value.count).toBe(1);
    });

    it('registers cleanup on DestroyRef', () => {
      const store = createCounterStore();
      injectStore(store);

      expect(mockDestroyRef.onDestroy).toHaveBeenCalledTimes(1);
    });

    it('unsubscribes from store on destroy', () => {
      const store = createCounterStore();
      injectStore(store);

      // SAFETY: injectStore was just called, so results[0] exists. The mock returns MockWritableSignal.
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      const angularSig = mockSignalFn.mock.results[0]!.value as MockWritableSignal<CounterState>;

      store.getState().increment();
      expect(angularSig._value.count).toBe(1);

      for (const fn of mockDestroyFns) {
        fn();
      }

      store.getState().increment();
      expect(angularSig._value.count).toBe(1); // no further updates
    });

    it('passes equal option to Angular signal', () => {
      const store = createCounterStore();
      const equal = (a: CounterState, b: CounterState) => a.count === b.count;

      injectStore(store, { equal });

      expect(mockSignalFn).toHaveBeenCalledTimes(1);
      // SAFETY: injectStore was called with { equal }, so calls[0] exists and [1] is the options arg.
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      expect(mockSignalFn.mock.calls[0]![1]).toEqual({ equal });
    });
  });

  describe('with selector', () => {
    it('initializes with the selected value', () => {
      const store = createCounterStore();
      injectStore(store, (s) => s.count);

      expect(mockSignalFn).toHaveBeenCalledTimes(1);
      // SAFETY: injectStore was just called, so calls[0] exists.
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      expect(mockSignalFn.mock.calls[0]![0]).toBe(0);
    });

    it('updates Angular signal when selected value changes', () => {
      const store = createCounterStore();
      injectStore(store, (s) => s.count);

      // SAFETY: injectStore was just called, so results[0] exists. The mock returns MockWritableSignal.
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      const angularSig = mockSignalFn.mock.results[0]!.value as MockWritableSignal<number>;

      store.getState().increment();
      expect(angularSig._value).toBe(1);

      store.getState().increment();
      expect(angularSig._value).toBe(2);
    });

    it('does not update Angular signal when selected value is unchanged', () => {
      const store = createCounterStore();
      injectStore(store, (s) => s.name);

      // SAFETY: injectStore was just called, so results[0] exists. The mock returns MockWritableSignal.
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      const angularSig = mockSignalFn.mock.results[0]!.value as MockWritableSignal<string>;
      const setSpy = vi.spyOn(angularSig, 'set');

      // Changing count does not change name
      store.getState().increment();
      expect(setSpy).not.toHaveBeenCalled();
      expect(angularSig._value).toBe('test');
    });

    it('passes equal option to Angular signal with selector', () => {
      const store = createCounterStore();
      const equal = (a: number, b: number) => Math.abs(a - b) < 5;

      injectStore(store, (s) => s.count, { equal });

      expect(mockSignalFn).toHaveBeenCalledTimes(1);
      // SAFETY: injectStore was called with { equal }, so calls[0] exists and [1] is the options arg.
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      expect(mockSignalFn.mock.calls[0]![1]).toEqual({ equal });
    });

    it('memoizes with Object.is by default', () => {
      const store = createCounterStore();
      const obj = { value: 1 };
      const selector = vi.fn((_s: CounterState) => obj);

      injectStore(store, selector);

      // SAFETY: injectStore was just called, so results[0] exists. The mock returns MockWritableSignal.
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      const angularSig = mockSignalFn.mock.results[0]!.value as MockWritableSignal<{
        value: number;
      }>;
      const setSpy = vi.spyOn(angularSig, 'set');

      // Same object reference — should not update
      store.getState().increment();
      expect(selector).toHaveBeenCalledTimes(2); // initial + 1 change
      expect(setSpy).not.toHaveBeenCalled();
    });

    it('unsubscribes from store on destroy with selector', () => {
      const store = createCounterStore();
      injectStore(store, (s) => s.count);

      // SAFETY: injectStore was just called, so results[0] exists. The mock returns MockWritableSignal.
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      const angularSig = mockSignalFn.mock.results[0]!.value as MockWritableSignal<number>;

      store.getState().increment();
      expect(angularSig._value).toBe(1);

      for (const fn of mockDestroyFns) {
        fn();
      }

      store.getState().increment();
      expect(angularSig._value).toBe(1);
    });
  });
});
