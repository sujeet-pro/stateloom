import { describe, it, expectTypeOf } from 'vitest';
import type {
  PersistMiddleware,
  PersistMiddlewareAPI,
  PersistSetFn,
  PersistErrorCode,
  StorageAdapter,
  PersistEnvelope,
  PersistOptions,
  MemoryStorageAdapter,
} from '../src/index.js';
import type { Middleware, MiddlewareAPI, SetFn } from '@stateloom/store';

type TestState = {
  count: number;
  name: string;
};

describe('type-level tests', () => {
  it('PersistMiddlewareAPI<T> is structurally assignable to MiddlewareAPI<T>', () => {
    expectTypeOf<PersistMiddlewareAPI<TestState>>().toExtend<MiddlewareAPI<TestState>>();
  });

  it('MiddlewareAPI<T> is structurally assignable to PersistMiddlewareAPI<T>', () => {
    expectTypeOf<MiddlewareAPI<TestState>>().toExtend<PersistMiddlewareAPI<TestState>>();
  });

  it('PersistSetFn<T> is assignable to SetFn<T>', () => {
    expectTypeOf<PersistSetFn<TestState>>().toExtend<SetFn<TestState>>();
  });

  it('PersistMiddleware<T> is structurally assignable to Middleware<T>', () => {
    // The extra methods (rehydrate, hasHydrated, etc.) should be ignored
    expectTypeOf<PersistMiddleware<TestState>>().toExtend<Middleware<TestState>>();
  });

  it('PersistErrorCode is a union of string literals', () => {
    expectTypeOf<PersistErrorCode>().toBeString();
    expectTypeOf<
      | 'StorageReadFailed'
      | 'StorageWriteFailed'
      | 'SerializationFailed'
      | 'DeserializationFailed'
      | 'MigrationFailed'
    >().toEqualTypeOf<PersistErrorCode>();
  });

  it('StorageAdapter supports sync and async return types', () => {
    expectTypeOf<StorageAdapter['getItem']>().returns.toEqualTypeOf<
      string | null | Promise<string | null>
    >();
    expectTypeOf<StorageAdapter['setItem']>().returns.toEqualTypeOf<void | Promise<void>>();
    expectTypeOf<StorageAdapter['removeItem']>().returns.toEqualTypeOf<void | Promise<void>>();
  });

  it('PersistEnvelope has correct shape', () => {
    expectTypeOf<PersistEnvelope<TestState>>().toHaveProperty('state');
    expectTypeOf<PersistEnvelope<TestState>>().toHaveProperty('version');
    expectTypeOf<PersistEnvelope<TestState>['state']>().toEqualTypeOf<TestState>();
    expectTypeOf<PersistEnvelope<TestState>['version']>().toEqualTypeOf<number>();
  });

  it('PersistOptions infers T correctly', () => {
    type Opts = PersistOptions<TestState>;
    expectTypeOf<Opts['key']>().toBeString();
    expectTypeOf<Opts['version']>().toEqualTypeOf<number | undefined>();
    expectTypeOf<Opts['partialize']>().toEqualTypeOf<
      ((state: TestState) => Partial<TestState>) | undefined
    >();
  });

  it('MemoryStorageAdapter extends StorageAdapter with clear()', () => {
    expectTypeOf<MemoryStorageAdapter>().toExtend<StorageAdapter>();
    expectTypeOf<MemoryStorageAdapter>().toHaveProperty('clear');
  });
});
