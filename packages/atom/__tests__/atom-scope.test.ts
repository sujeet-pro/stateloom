import { describe, it, expect, vi } from 'vitest';
import { signal } from '@stateloom/core';
import { atom, derived, createAtomScope } from '../src/index.js';

describe('createAtomScope', () => {
  it('creates an isolated scope', () => {
    const count = atom(0);
    const scope = createAtomScope();

    expect(scope.get(count)).toBe(0);
    scope.set(count, 10);
    expect(scope.get(count)).toBe(10);

    // Default scope unchanged
    expect(count.get()).toBe(0);
  });

  it('multiple scopes are independent', () => {
    const count = atom(0);
    const scope1 = createAtomScope();
    const scope2 = createAtomScope();

    scope1.set(count, 10);
    scope2.set(count, 20);

    expect(scope1.get(count)).toBe(10);
    expect(scope2.get(count)).toBe(20);
    expect(count.get()).toBe(0);
  });

  it('resolves derived atoms within scope', () => {
    const count = atom(0);
    const doubled = derived((get) => get(count) * 2);
    const scope = createAtomScope();

    scope.set(count, 5);
    expect(scope.get(doubled)).toBe(10);

    // Default scope still sees 0
    expect(doubled.get()).toBe(0);
  });

  it('scope.sub() subscribes within scope', () => {
    const count = atom(0);
    const scope = createAtomScope();
    const listener = vi.fn();

    scope.sub(count, listener);
    scope.set(count, 5);

    expect(listener).toHaveBeenCalledWith(5);
  });

  it('scope subscription unsubscribes correctly', () => {
    const count = atom(0);
    const scope = createAtomScope();
    const listener = vi.fn();

    const unsub = scope.sub(count, listener);
    scope.set(count, 1);
    expect(listener).toHaveBeenCalledTimes(1);

    unsub();
    scope.set(count, 2);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('derived atoms chain correctly within scope', () => {
    const base = atom(2);
    const doubled = derived((get) => get(base) * 2);
    const quadrupled = derived((get) => get(doubled) * 2);
    const scope = createAtomScope();

    scope.set(base, 3);
    expect(scope.get(quadrupled)).toBe(12);
  });

  it('scope supports subscribing to derived atoms', () => {
    const count = atom(0);
    const doubled = derived((get) => get(count) * 2);
    const scope = createAtomScope();
    const listener = vi.fn();

    scope.sub(doubled, listener);
    scope.set(count, 5);

    expect(listener).toHaveBeenCalledWith(10);
  });

  it('scope does not leak between scope and default', () => {
    const count = atom(0);
    const scope = createAtomScope();

    count.set(100);
    expect(scope.get(count)).toBe(0); // scope has its own signal

    scope.set(count, 200);
    expect(count.get()).toBe(100); // default unchanged by scope
  });

  it('each atom access within scope is cached', () => {
    const count = atom(0);
    const scope = createAtomScope();

    scope.set(count, 5);
    expect(scope.get(count)).toBe(5);
    expect(scope.get(count)).toBe(5); // still cached
  });

  it('works with multiple atom types in same scope', () => {
    const count = atom(0);
    const doubled = derived((get) => get(count) * 2);
    const scope = createAtomScope();

    scope.set(count, 7);
    expect(scope.get(count)).toBe(7);
    expect(scope.get(doubled)).toBe(14);
  });

  it('treats non-registered subscribable as raw interop (passthrough)', () => {
    // A core signal is not a registered atom, so the scope
    // should pass it through as-is (interop path)
    const s = signal(42);
    const scope = createAtomScope();

    // The scope should read the raw subscribable's value
    expect(scope.get(s)).toBe(42);
  });

  it('supports subscribing to non-registered subscribable (interop)', () => {
    const s = signal(0);
    const scope = createAtomScope();
    const listener = vi.fn();

    scope.sub(s, listener);
    s.set(5);

    expect(listener).toHaveBeenCalledWith(5);
  });
});
