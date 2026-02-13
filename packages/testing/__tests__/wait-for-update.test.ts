import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { waitForUpdate, mockSubscribable } from '../src/index.js';
import type { MockSubscribable } from '../src/index.js';

describe('waitForUpdate', () => {
  let mock: MockSubscribable<number>;

  beforeEach(() => {
    vi.useFakeTimers();
    mock = mockSubscribable(0);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('resolves with the next emitted value', async () => {
    const promise = waitForUpdate(mock);

    mock.emit(42);

    await expect(promise).resolves.toBe(42);
  });

  it('resolves only with the first emission', async () => {
    const promise = waitForUpdate(mock);

    mock.emit(1);
    mock.emit(2);
    mock.emit(3);

    await expect(promise).resolves.toBe(1);
  });

  it('auto-unsubscribes after resolution', async () => {
    const promise = waitForUpdate(mock);
    expect(mock.getSubscriberCount()).toBe(1);

    mock.emit(1);
    await promise;

    expect(mock.getSubscriberCount()).toBe(0);
  });

  it('rejects on timeout', async () => {
    const promise = waitForUpdate(mock, { timeout: 100 });

    vi.advanceTimersByTime(100);

    await expect(promise).rejects.toThrow('waitForUpdate timed out after 100ms');
  });

  it('auto-unsubscribes after timeout', async () => {
    const promise = waitForUpdate(mock, { timeout: 100 });
    expect(mock.getSubscriberCount()).toBe(1);

    vi.advanceTimersByTime(100);

    try {
      await promise;
    } catch {
      // expected
    }

    expect(mock.getSubscriberCount()).toBe(0);
  });

  it('uses default timeout of 5000ms', async () => {
    const promise = waitForUpdate(mock);

    vi.advanceTimersByTime(4999);

    // Still pending — should not have rejected yet
    mock.emit(99);
    await expect(promise).resolves.toBe(99);
  });

  it('rejects at default timeout of 5000ms', async () => {
    const promise = waitForUpdate(mock);

    vi.advanceTimersByTime(5000);

    await expect(promise).rejects.toThrow('waitForUpdate timed out after 5000ms');
  });

  it('works with non-numeric types', async () => {
    const strMock = mockSubscribable('initial');
    const promise = waitForUpdate(strMock);

    strMock.emit('updated');

    await expect(promise).resolves.toBe('updated');
  });
});
