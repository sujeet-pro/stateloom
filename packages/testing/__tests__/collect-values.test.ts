import { describe, it, expect, beforeEach } from 'vitest';

import { collectValues, mockSubscribable } from '../src/index.js';
import type { MockSubscribable, CollectedValues } from '../src/index.js';

describe('collectValues', () => {
  let mock: MockSubscribable<number>;

  beforeEach(() => {
    mock = mockSubscribable(0);
  });

  it('returns an empty array before any emissions', () => {
    const values = collectValues(mock);
    expect([...values]).toEqual([]);
    expect(values.length).toBe(0);
    values.unsubscribe();
  });

  it('collects emitted values', () => {
    const values = collectValues(mock);

    mock.emit(1);
    mock.emit(2);
    mock.emit(3);

    expect([...values]).toEqual([1, 2, 3]);
    values.unsubscribe();
  });

  it('stops collecting after unsubscribe', () => {
    const values = collectValues(mock);

    mock.emit(1);
    values.unsubscribe();
    mock.emit(2);

    expect([...values]).toEqual([1]);
  });

  describe('includeInitial', () => {
    it('does not include initial value by default', () => {
      const values = collectValues(mock);
      expect([...values]).toEqual([]);
      values.unsubscribe();
    });

    it('includes initial value when includeInitial is true', () => {
      const values = collectValues(mock, { includeInitial: true });
      expect([...values]).toEqual([0]);
      values.unsubscribe();
    });

    it('includes initial value followed by emitted values', () => {
      const values = collectValues(mock, { includeInitial: true });

      mock.emit(10);
      mock.emit(20);

      expect([...values]).toEqual([0, 10, 20]);
      values.unsubscribe();
    });
  });

  describe('array semantics', () => {
    it('is a real array', () => {
      const values = collectValues(mock);
      expect(Array.isArray(values)).toBe(true);
      values.unsubscribe();
    });

    it('supports array indexing', () => {
      const values = collectValues(mock);
      mock.emit(42);
      expect(values[0]).toBe(42);
      values.unsubscribe();
    });

    it('supports array methods', () => {
      const values = collectValues(mock);
      mock.emit(1);
      mock.emit(2);
      mock.emit(3);

      expect(values.filter((v) => v > 1)).toEqual([2, 3]);
      expect(values.map((v) => v * 2)).toEqual([2, 4, 6]);
      values.unsubscribe();
    });

    it('has unsubscribe as a method on the array', () => {
      const values: CollectedValues<number> = collectValues(mock);
      expect(typeof values.unsubscribe).toBe('function');
      values.unsubscribe();
    });
  });
});
