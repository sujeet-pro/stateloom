import { describe, it, expect, vi, beforeEach } from 'vitest';

import { mockSubscribable } from '../src/index.js';
import type { MockSubscribable } from '../src/index.js';

describe('mockSubscribable', () => {
  let mock: MockSubscribable<number>;

  beforeEach(() => {
    mock = mockSubscribable(0);
  });

  describe('get', () => {
    it('returns the initial value', () => {
      expect(mock.get()).toBe(0);
    });

    it('returns the latest emitted value', () => {
      mock.emit(42);
      expect(mock.get()).toBe(42);
    });
  });

  describe('emit', () => {
    it('updates the current value', () => {
      mock.emit(5);
      expect(mock.get()).toBe(5);
    });

    it('notifies subscribers synchronously', () => {
      const listener = vi.fn();
      mock.subscribe(listener);

      mock.emit(10);
      expect(listener).toHaveBeenCalledWith(10);
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('notifies multiple subscribers in registration order', () => {
      const order: number[] = [];
      mock.subscribe(() => order.push(1));
      mock.subscribe(() => order.push(2));
      mock.subscribe(() => order.push(3));

      mock.emit(99);
      expect(order).toEqual([1, 2, 3]);
    });
  });

  describe('subscribe / unsubscribe', () => {
    it('returns an unsubscribe function', () => {
      const unsub = mock.subscribe(vi.fn());
      expect(typeof unsub).toBe('function');
    });

    it('stops receiving notifications after unsubscribe', () => {
      const listener = vi.fn();
      const unsub = mock.subscribe(listener);

      mock.emit(1);
      expect(listener).toHaveBeenCalledTimes(1);

      unsub();
      mock.emit(2);
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('unsubscribe is idempotent', () => {
      const listener = vi.fn();
      const unsub = mock.subscribe(listener);

      unsub();
      unsub(); // second call is a no-op

      mock.emit(1);
      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('getSubscriberCount', () => {
    it('returns 0 with no subscribers', () => {
      expect(mock.getSubscriberCount()).toBe(0);
    });

    it('tracks active subscribers', () => {
      const unsub1 = mock.subscribe(vi.fn());
      mock.subscribe(vi.fn());
      expect(mock.getSubscriberCount()).toBe(2);

      unsub1();
      expect(mock.getSubscriberCount()).toBe(1);
    });
  });

  describe('reset', () => {
    it('restores the initial value', () => {
      mock.emit(999);
      mock.reset();
      expect(mock.get()).toBe(0);
    });

    it('clears all subscribers', () => {
      mock.subscribe(vi.fn());
      mock.subscribe(vi.fn());
      expect(mock.getSubscriberCount()).toBe(2);

      mock.reset();
      expect(mock.getSubscriberCount()).toBe(0);
    });

    it('does not notify cleared subscribers on subsequent emit', () => {
      const listener = vi.fn();
      mock.subscribe(listener);

      mock.reset();
      mock.emit(42);
      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('with non-primitive types', () => {
    it('works with object values', () => {
      const objMock = mockSubscribable({ name: 'alice' });
      expect(objMock.get()).toEqual({ name: 'alice' });

      objMock.emit({ name: 'bob' });
      expect(objMock.get()).toEqual({ name: 'bob' });
    });

    it('works with array values', () => {
      const arrMock = mockSubscribable([1, 2, 3]);
      expect(arrMock.get()).toEqual([1, 2, 3]);

      arrMock.emit([4, 5]);
      expect(arrMock.get()).toEqual([4, 5]);
    });
  });
});
