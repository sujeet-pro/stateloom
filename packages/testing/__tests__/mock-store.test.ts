import { describe, it, expect, vi, beforeEach } from 'vitest';

import { mockStore } from '../src/index.js';
import type { MockStoreApi } from '../src/index.js';

type TestState = {
  count: number;
  name: string;
};

describe('mockStore', () => {
  let store: MockStoreApi<TestState>;

  beforeEach(() => {
    store = mockStore({ count: 0, name: 'test' });
  });

  describe('get / getState', () => {
    it('returns initial state via get()', () => {
      expect(store.get()).toEqual({ count: 0, name: 'test' });
    });

    it('returns initial state via getState()', () => {
      expect(store.getState()).toEqual({ count: 0, name: 'test' });
    });

    it('get() and getState() return the same reference', () => {
      expect(store.get()).toBe(store.getState());
    });
  });

  describe('setState', () => {
    it('merges partial state', () => {
      store.setState({ count: 5 });
      expect(store.getState()).toEqual({ count: 5, name: 'test' });
    });

    it('accepts an updater function', () => {
      store.setState((s) => ({ count: s.count + 10 }));
      expect(store.getState()).toEqual({ count: 10, name: 'test' });
    });

    it('creates a new state reference on each set', () => {
      const before = store.getState();
      store.setState({ count: 1 });
      expect(store.getState()).not.toBe(before);
    });

    it('notifies subscribers with new and previous state', () => {
      const listener = vi.fn();
      store.subscribe(listener);

      store.setState({ count: 42 });

      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(
        { count: 42, name: 'test' },
        { count: 0, name: 'test' },
      );
    });

    it('is a no-op after destroy', () => {
      store.destroy();
      store.setState({ count: 999 });
      expect(store.getState()).toEqual({ count: 0, name: 'test' });
    });
  });

  describe('subscribe', () => {
    it('returns an unsubscribe function', () => {
      const unsub = store.subscribe(vi.fn());
      expect(typeof unsub).toBe('function');
    });

    it('stops notifications after unsubscribe', () => {
      const listener = vi.fn();
      const unsub = store.subscribe(listener);

      store.setState({ count: 1 });
      expect(listener).toHaveBeenCalledTimes(1);

      unsub();
      store.setState({ count: 2 });
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('unsubscribe is idempotent', () => {
      const listener = vi.fn();
      const unsub = store.subscribe(listener);

      unsub();
      unsub();

      store.setState({ count: 1 });
      expect(listener).not.toHaveBeenCalled();
    });

    it('notifies multiple subscribers', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();
      store.subscribe(listener1);
      store.subscribe(listener2);

      store.setState({ count: 7 });

      expect(listener1).toHaveBeenCalledTimes(1);
      expect(listener2).toHaveBeenCalledTimes(1);
    });
  });

  describe('getInitialState', () => {
    it('returns the original state', () => {
      store.setState({ count: 100, name: 'changed' });
      expect(store.getInitialState()).toEqual({ count: 0, name: 'test' });
    });

    it('returns a frozen object', () => {
      expect(Object.isFrozen(store.getInitialState())).toBe(true);
    });

    it('returns the same reference on repeated calls', () => {
      expect(store.getInitialState()).toBe(store.getInitialState());
    });
  });

  describe('destroy', () => {
    it('makes setState a no-op', () => {
      const listener = vi.fn();
      store.subscribe(listener);

      store.destroy();
      store.setState({ count: 999 });

      expect(listener).not.toHaveBeenCalled();
      expect(store.getState()).toEqual({ count: 0, name: 'test' });
    });

    it('does not affect getState', () => {
      store.setState({ count: 5 });
      store.destroy();
      expect(store.getState()).toEqual({ count: 5, name: 'test' });
    });
  });

  describe('getStateHistory', () => {
    it('starts with initial state', () => {
      expect(store.getStateHistory()).toEqual([{ count: 0, name: 'test' }]);
    });

    it('records each state transition', () => {
      store.setState({ count: 1 });
      store.setState({ count: 2 });

      expect(store.getStateHistory()).toEqual([
        { count: 0, name: 'test' },
        { count: 1, name: 'test' },
        { count: 2, name: 'test' },
      ]);
    });

    it('stores snapshots, not references', () => {
      store.setState({ count: 1 });
      const history = store.getStateHistory();
      // History entries should not be the same reference as current state
      expect(history[1]).not.toBe(store.getState());
      expect(history[1]).toEqual(store.getState());
    });
  });

  describe('reset', () => {
    it('restores initial state', () => {
      store.setState({ count: 100, name: 'changed' });
      store.reset();
      expect(store.getState()).toEqual({ count: 0, name: 'test' });
    });

    it('clears subscribers', () => {
      const listener = vi.fn();
      store.subscribe(listener);

      store.reset();
      store.setState({ count: 1 });
      expect(listener).not.toHaveBeenCalled();
    });

    it('clears state history', () => {
      store.setState({ count: 1 });
      store.setState({ count: 2 });
      store.reset();
      expect(store.getStateHistory()).toEqual([{ count: 0, name: 'test' }]);
    });

    it('un-destroys the store', () => {
      store.destroy();
      store.reset();

      store.setState({ count: 42 });
      expect(store.getState()).toEqual({ count: 42, name: 'test' });
    });
  });
});
