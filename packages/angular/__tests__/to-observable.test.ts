import { describe, it, expect, vi } from 'vitest';
import { signal } from '@stateloom/core';
import { firstValueFrom, take, toArray } from 'rxjs';
import { toObservable } from '../src/to-observable.js';

describe('toObservable', () => {
  it('emits current value immediately on subscription', async () => {
    const s = signal(42);
    const obs$ = toObservable(s);
    const value = await firstValueFrom(obs$);
    expect(value).toBe(42);
  });

  it('emits subsequent changes from the subscribable', async () => {
    const s = signal(0);
    const obs$ = toObservable(s);

    const valuesPromise = firstValueFrom(obs$.pipe(take(3), toArray()));

    s.set(1);
    s.set(2);

    const values = await valuesPromise;
    expect(values).toEqual([0, 1, 2]);
  });

  it('unsubscribes from subscribable on Observable teardown', () => {
    const s = signal(0);
    const obs$ = toObservable(s);

    const listener = vi.fn();
    const subscription = obs$.subscribe(listener);
    expect(listener).toHaveBeenCalledTimes(1); // initial value
    expect(listener).toHaveBeenCalledWith(0);

    s.set(1);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(listener).toHaveBeenCalledWith(1);

    subscription.unsubscribe();

    s.set(2);
    expect(listener).toHaveBeenCalledTimes(2); // no more notifications
  });

  it('works with multiple subscribers independently', () => {
    const s = signal('hello');
    const obs$ = toObservable(s);

    const listener1 = vi.fn();
    const listener2 = vi.fn();

    const sub1 = obs$.subscribe(listener1);
    const sub2 = obs$.subscribe(listener2);

    expect(listener1).toHaveBeenCalledWith('hello');
    expect(listener2).toHaveBeenCalledWith('hello');

    s.set('world');
    expect(listener1).toHaveBeenCalledWith('world');
    expect(listener2).toHaveBeenCalledWith('world');

    sub1.unsubscribe();

    s.set('!');
    expect(listener1).toHaveBeenCalledTimes(2); // stopped at 'world'
    expect(listener2).toHaveBeenCalledWith('!');

    sub2.unsubscribe();
  });

  it('works with object values', () => {
    const s = signal({ count: 0 });
    const obs$ = toObservable(s);

    const listener = vi.fn();
    const sub = obs$.subscribe(listener);

    expect(listener).toHaveBeenCalledWith({ count: 0 });

    const next = { count: 1 };
    s.set(next);
    expect(listener).toHaveBeenCalledWith(next);

    sub.unsubscribe();
  });
});
