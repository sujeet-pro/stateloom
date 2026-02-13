import { describe, it, expect, vi } from 'vitest';
import { Subject, of, EMPTY } from 'rxjs';
import { fromObservable } from '../src/from-observable.js';

describe('fromObservable', () => {
  it('returns initial value from get() before any emission', () => {
    const subject = new Subject<number>();
    const subscribable = fromObservable(subject, 0);
    expect(subscribable.get()).toBe(0);
  });

  it('subscribes to source on first listener', () => {
    const subject = new Subject<number>();
    const subscribable = fromObservable(subject, 0);

    expect(subject.observed).toBe(false);

    const listener = vi.fn();
    subscribable.subscribe(listener);

    expect(subject.observed).toBe(true);
  });

  it('emits values to listeners when source emits', () => {
    const subject = new Subject<number>();
    const subscribable = fromObservable(subject, 0);

    const listener = vi.fn();
    subscribable.subscribe(listener);

    subject.next(1);
    expect(listener).toHaveBeenCalledWith(1);

    subject.next(2);
    expect(listener).toHaveBeenCalledWith(2);
  });

  it('updates get() when source emits', () => {
    const subject = new Subject<number>();
    const subscribable = fromObservable(subject, 0);

    const listener = vi.fn();
    subscribable.subscribe(listener);

    subject.next(42);
    expect(subscribable.get()).toBe(42);
  });

  it('unsubscribes from source when last listener detaches', () => {
    const subject = new Subject<number>();
    const subscribable = fromObservable(subject, 0);

    const unsub1 = subscribable.subscribe(vi.fn());
    const unsub2 = subscribable.subscribe(vi.fn());

    expect(subject.observed).toBe(true);

    unsub1();
    expect(subject.observed).toBe(true); // still one listener

    unsub2();
    expect(subject.observed).toBe(false); // all listeners gone
  });

  it('resubscribes to source when a new listener attaches after disconnect', () => {
    const subject = new Subject<number>();
    const subscribable = fromObservable(subject, 0);

    const unsub1 = subscribable.subscribe(vi.fn());
    subject.next(5);
    unsub1();
    expect(subject.observed).toBe(false);

    // Value is retained
    expect(subscribable.get()).toBe(5);

    const listener = vi.fn();
    subscribable.subscribe(listener);
    expect(subject.observed).toBe(true);

    subject.next(10);
    expect(listener).toHaveBeenCalledWith(10);
  });

  it('retains last value when Observable completes', () => {
    const subject = new Subject<number>();
    const subscribable = fromObservable(subject, 0);

    const listener = vi.fn();
    subscribable.subscribe(listener);

    subject.next(99);
    subject.complete();

    expect(subscribable.get()).toBe(99);
  });

  it('retains last value when Observable errors', () => {
    const subject = new Subject<number>();
    const subscribable = fromObservable(subject, 0);

    const listener = vi.fn();
    subscribable.subscribe(listener);

    subject.next(42);
    // Error silently swallowed
    subject.error(new Error('test'));

    expect(subscribable.get()).toBe(42);
  });

  it('works with synchronous Observable (of)', () => {
    const subscribable = fromObservable(of(1, 2, 3), 0);

    const listener = vi.fn();
    subscribable.subscribe(listener);

    // of() emits synchronously, so listener gets all values
    expect(listener).toHaveBeenCalledTimes(3);
    expect(listener).toHaveBeenNthCalledWith(1, 1);
    expect(listener).toHaveBeenNthCalledWith(2, 2);
    expect(listener).toHaveBeenNthCalledWith(3, 3);
    expect(subscribable.get()).toBe(3);
  });

  it('handles EMPTY Observable', () => {
    const subscribable = fromObservable(EMPTY, 'default');

    const listener = vi.fn();
    subscribable.subscribe(listener);

    expect(listener).not.toHaveBeenCalled();
    expect(subscribable.get()).toBe('default');
  });

  it('supports multiple concurrent listeners', () => {
    const subject = new Subject<number>();
    const subscribable = fromObservable(subject, 0);

    const listener1 = vi.fn();
    const listener2 = vi.fn();

    subscribable.subscribe(listener1);
    subscribable.subscribe(listener2);

    subject.next(5);
    expect(listener1).toHaveBeenCalledWith(5);
    expect(listener2).toHaveBeenCalledWith(5);
  });
});
