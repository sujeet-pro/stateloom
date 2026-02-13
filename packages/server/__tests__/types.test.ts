import { describe, it, expectTypeOf } from 'vitest';
import type { Scope } from '@stateloom/core';
import type { ManagedScope, ServerScope } from '../src/index.js';
import { createServerScope } from '../src/index.js';

describe('type compatibility', () => {
  it('ServerScope extends Scope', () => {
    expectTypeOf<ServerScope>().toExtend<Scope>();
  });

  it('ManagedScope extends Scope', () => {
    expectTypeOf<ManagedScope>().toExtend<Scope>();
  });

  it('ManagedScope has a readonly id', () => {
    expectTypeOf<ManagedScope['id']>().toEqualTypeOf<string>();
  });

  it('ServerScope.fork() returns ManagedScope', () => {
    expectTypeOf<ServerScope['fork']>().returns.toEqualTypeOf<ManagedScope>();
  });

  it('ServerScope.getScope() returns ManagedScope | undefined', () => {
    expectTypeOf<ServerScope['getScope']>().returns.toEqualTypeOf<ManagedScope | undefined>();
  });

  it('createServerScope() returns ServerScope', () => {
    expectTypeOf(createServerScope).returns.toEqualTypeOf<ServerScope>();
  });
});
