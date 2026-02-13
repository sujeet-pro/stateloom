import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Scope } from '@stateloom/core';

// Mock @angular/core before importing the module under test
const mockMakeEnvironmentProviders = vi.fn((providers: unknown) => ({
  __providers: providers,
}));

const mockInject = vi.fn();

vi.mock('@angular/core', () => ({
  InjectionToken: class MockInjectionToken<_T> {
    readonly description: string;
    constructor(description: string) {
      this.description = description;
    }
  },
  inject: (...args: unknown[]) => mockInject(...args) as unknown,
  makeEnvironmentProviders: (providers: unknown) => mockMakeEnvironmentProviders(providers),
}));

// Import after mocking
const { STATELOOM_SCOPE, provideStateloomScope, injectScope } = await import('../src/providers.js');

describe('STATELOOM_SCOPE', () => {
  it('is an InjectionToken with descriptive name', () => {
    expect(STATELOOM_SCOPE).toBeDefined();
    // SAFETY: Angular's InjectionToken stores the description as `_desc` (protected),
    // but our mock exposes it as `description`. Cast to access the mock property.
    expect((STATELOOM_SCOPE as unknown as { description: string }).description).toBe(
      'STATELOOM_SCOPE',
    );
  });
});

describe('provideStateloomScope', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls makeEnvironmentProviders with the scope', () => {
    // SAFETY: Partial mock of Scope interface — only the methods needed by provideStateloomScope.
    const scope = {
      fork: vi.fn(),
      get: vi.fn(),
      set: vi.fn(),
      serialize: vi.fn(),
    } as unknown as Scope;

    const result = provideStateloomScope(scope);

    expect(mockMakeEnvironmentProviders).toHaveBeenCalledTimes(1);
    // SAFETY: provideStateloomScope was just called, so calls[0] exists.
    // The mock arg is typed as unknown; we know it's an array of provider objects.
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const providers = mockMakeEnvironmentProviders.mock.calls[0]![0] as {
      provide: unknown;
      useValue: unknown;
    }[];
    expect(providers).toHaveLength(1);
    // SAFETY: We just asserted providers has length 1, so [0] is defined.
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    expect(providers[0]!.provide).toBe(STATELOOM_SCOPE);
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    expect(providers[0]!.useValue).toBe(scope);
    expect(result).toBeDefined();
  });
});

describe('injectScope', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns the scope when provided', () => {
    // SAFETY: Partial mock of Scope interface — only the methods needed for this test.
    const scope = {
      fork: vi.fn(),
      get: vi.fn(),
      set: vi.fn(),
      serialize: vi.fn(),
    } as unknown as Scope;
    mockInject.mockReturnValue(scope);

    const result = injectScope();

    expect(result).toBe(scope);
    expect(mockInject).toHaveBeenCalledWith(STATELOOM_SCOPE, { optional: true });
  });

  it('returns undefined when no scope is provided', () => {
    mockInject.mockReturnValue(null);

    const result = injectScope();

    expect(result).toBeUndefined();
    expect(mockInject).toHaveBeenCalledWith(STATELOOM_SCOPE, { optional: true });
  });
});
