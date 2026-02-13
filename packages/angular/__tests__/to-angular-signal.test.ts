import { describe, it, expect, vi, beforeEach } from 'vitest';
import { signal } from '@stateloom/core';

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

const { toAngularSignal } = await import('../src/to-angular-signal.js');

describe('toAngularSignal', () => {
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

  it('initializes with the current subscribable value', () => {
    const s = signal(42);
    toAngularSignal(s);

    expect(mockSignalFn).toHaveBeenCalledTimes(1);
    // SAFETY: toAngularSignal was just called, so calls[0] exists.
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    expect(mockSignalFn.mock.calls[0]![0]).toBe(42);
  });

  it('returns a readonly Angular signal', () => {
    const s = signal(0);
    const result = toAngularSignal(s);

    expect(typeof result).toBe('function');
  });

  it('updates Angular signal when subscribable changes', () => {
    const s = signal(0);
    toAngularSignal(s);

    // SAFETY: toAngularSignal was just called, so results[0] exists. The mock returns MockWritableSignal.
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const angularSig = mockSignalFn.mock.results[0]!.value as MockWritableSignal<number>;

    s.set(5);
    expect(angularSig._value).toBe(5);

    s.set(10);
    expect(angularSig._value).toBe(10);
  });

  it('registers cleanup on DestroyRef', () => {
    const s = signal(0);
    toAngularSignal(s);

    expect(mockDestroyRef.onDestroy).toHaveBeenCalledTimes(1);
    expect(mockDestroyFns).toHaveLength(1);
  });

  it('unsubscribes from subscribable on destroy', () => {
    const s = signal(0);
    toAngularSignal(s);

    // SAFETY: toAngularSignal was just called, so results[0] exists. The mock returns MockWritableSignal.
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const angularSig = mockSignalFn.mock.results[0]!.value as MockWritableSignal<number>;

    s.set(1);
    expect(angularSig._value).toBe(1);

    // Simulate destroy
    for (const fn of mockDestroyFns) {
      fn();
    }

    s.set(2);
    expect(angularSig._value).toBe(1); // should not update
  });

  it('passes equal option to Angular signal', () => {
    const s = signal(0);
    const equal = (a: number, b: number) => a === b;

    toAngularSignal(s, { equal });

    expect(mockSignalFn).toHaveBeenCalledTimes(1);
    // SAFETY: toAngularSignal was just called, so calls[0] exists.
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    expect(mockSignalFn.mock.calls[0]![0]).toBe(0);
    // SAFETY: toAngularSignal was called with { equal }, so calls[0][1] is the options arg.
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    expect(mockSignalFn.mock.calls[0]![1]).toEqual({ equal });
  });

  it('does not pass options when equal is not provided', () => {
    const s = signal(0);
    toAngularSignal(s);

    expect(mockSignalFn).toHaveBeenCalledTimes(1);
    // SAFETY: toAngularSignal was just called, so calls[0] exists.
    expect(mockSignalFn.mock.calls[0]).toHaveLength(1);
  });

  it('works with object values', () => {
    const s = signal({ name: 'Alice' });
    toAngularSignal(s);

    // SAFETY: toAngularSignal was just called, so results[0] exists. The mock returns MockWritableSignal.
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const angularSig = mockSignalFn.mock.results[0]!.value as MockWritableSignal<{ name: string }>;

    const next = { name: 'Bob' };
    s.set(next);
    expect(angularSig._value).toBe(next);
  });
});
