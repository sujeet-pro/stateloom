import { describe, it, expect, vi, beforeEach, expectTypeOf } from 'vitest';
import type { Scope } from '@stateloom/core';

// Mock the svelte module before importing scope utilities
const mockSetContext = vi.fn();
const mockGetContext = vi.fn();

vi.mock('svelte', () => ({
  setContext: mockSetContext,
  getContext: mockGetContext,
}));

// Import after mocking
const { SCOPE_KEY, setScope, getScope } = await import('../src/scope.js');

describe('SCOPE_KEY', () => {
  it('is a symbol', () => {
    expect(typeof SCOPE_KEY).toBe('symbol');
  });

  it('has a descriptive string', () => {
    expect(SCOPE_KEY.toString()).toContain('stateloom-scope');
  });

  it('is unique (not equal to another symbol with the same description)', () => {
    const other = Symbol('stateloom-scope');
    expect(SCOPE_KEY).not.toBe(other);
  });
});

describe('setScope', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('delegates to setContext with SCOPE_KEY and the scope', () => {
    // SAFETY: Partial mock of Scope interface — only the methods needed for this test.
    const mockScope = { fork: vi.fn(), get: vi.fn(), set: vi.fn(), serialize: vi.fn() } as Scope;

    setScope(mockScope);

    expect(mockSetContext).toHaveBeenCalledOnce();
    expect(mockSetContext).toHaveBeenCalledWith(SCOPE_KEY, mockScope);
  });
});

describe('getScope', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns the scope from getContext', () => {
    // SAFETY: Partial mock of Scope interface — only the methods needed for this test.
    const mockScope = { fork: vi.fn(), get: vi.fn(), set: vi.fn(), serialize: vi.fn() } as Scope;
    mockGetContext.mockReturnValue(mockScope);

    const result = getScope();

    expect(mockGetContext).toHaveBeenCalledOnce();
    expect(mockGetContext).toHaveBeenCalledWith(SCOPE_KEY);
    expect(result).toBe(mockScope);
  });

  it('returns undefined when getContext returns undefined (Svelte 5)', () => {
    mockGetContext.mockReturnValue(undefined);

    const result = getScope();

    expect(result).toBeUndefined();
  });

  it('returns undefined when getContext throws (Svelte 4 missing key)', () => {
    mockGetContext.mockImplementation(() => {
      throw new Error('Function called outside component initialization');
    });

    const result = getScope();

    expect(result).toBeUndefined();
  });

  it('returns correct type', () => {
    expectTypeOf(getScope).returns.toEqualTypeOf<Scope | undefined>();
  });
});
