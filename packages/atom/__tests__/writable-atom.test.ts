import { describe, it, expect, vi } from 'vitest';
import { atom, derived, writableAtom } from '../src/index.js';

describe('writableAtom', () => {
  describe('write-only (read: null)', () => {
    it('executes write function', () => {
      const count = atom(0);
      const increment = writableAtom(null, (get, set) => {
        set(count, get(count) + 1);
      });

      increment.write();
      expect(count.get()).toBe(1);

      increment.write();
      expect(count.get()).toBe(2);
    });

    it('write-only atom get() returns null', () => {
      const count = atom(0);
      const increment = writableAtom(null, (get, set) => {
        set(count, get(count) + 1);
      });

      expect(increment.get()).toBeNull();
    });

    it('write function receives arguments', () => {
      const count = atom(0);
      const add = writableAtom(null, (get, set, amount: number) => {
        set(count, get(count) + amount);
      });

      add.write(5);
      expect(count.get()).toBe(5);

      add.write(3);
      expect(count.get()).toBe(8);
    });

    it('write function can return a value', () => {
      const count = atom(0);
      const getAndIncrement = writableAtom(null, (get, set) => {
        const prev = get(count);
        set(count, prev + 1);
        return prev;
      });

      expect(getAndIncrement.write()).toBe(0);
      expect(getAndIncrement.write()).toBe(1);
      expect(count.get()).toBe(2);
    });

    it('write function can read multiple atoms', () => {
      const a = atom(1);
      const b = atom(2);
      const result = atom(0);

      const sum = writableAtom(null, (get, set) => {
        set(result, get(a) + get(b));
      });

      sum.write();
      expect(result.get()).toBe(3);

      a.set(10);
      sum.write();
      expect(result.get()).toBe(12);
    });

    it('write function can set multiple atoms', () => {
      const x = atom(0);
      const y = atom(0);

      const setPoint = writableAtom(null, (_get, set, px: number, py: number) => {
        set(x, px);
        set(y, py);
      });

      setPoint.write(3, 4);
      expect(x.get()).toBe(3);
      expect(y.get()).toBe(4);
    });
  });

  describe('read + write', () => {
    it('has readable value from read function', () => {
      const celsius = atom(0);
      const fahrenheit = writableAtom(
        (get) => (get(celsius) * 9) / 5 + 32,
        (_get, set, f: number) => {
          set(celsius, ((f - 32) * 5) / 9);
        },
      );

      expect(fahrenheit.get()).toBe(32);
    });

    it('write function updates the derived value', () => {
      const celsius = atom(0);
      const fahrenheit = writableAtom(
        (get) => (get(celsius) * 9) / 5 + 32,
        (_get, set, f: number) => {
          set(celsius, ((f - 32) * 5) / 9);
        },
      );

      fahrenheit.write(212);
      expect(celsius.get()).toBe(100);
      expect(fahrenheit.get()).toBe(212);
    });

    it('subscribes to read value changes', () => {
      const count = atom(0);
      const doubled = writableAtom(
        (get) => get(count) * 2,
        (get, set) => {
          set(count, get(count) + 1);
        },
      );

      const listener = vi.fn();
      doubled.subscribe(listener);

      count.set(5);
      expect(listener).toHaveBeenCalledWith(10);
    });
  });

  describe('reset pattern', () => {
    it('resets atom to initial value', () => {
      const initialValue = 42;
      const count = atom(initialValue);
      const reset = writableAtom(null, (_get, set) => {
        set(count, initialValue);
      });

      count.set(100);
      expect(count.get()).toBe(100);

      reset.write();
      expect(count.get()).toBe(42);
    });
  });

  describe('edge cases', () => {
    it('write function can read derived atoms via get', () => {
      const count = atom(0);
      const doubled = derived((get) => get(count) * 2);
      const logDoubled = writableAtom(null, (get, _set) => {
        return get(doubled);
      });

      expect(logDoubled.write()).toBe(0);
      count.set(5);
      expect(logDoubled.write()).toBe(10);
    });

    it('subscribe works on write-only atoms', () => {
      const count = atom(0);
      const increment = writableAtom(null, (get, set) => {
        set(count, get(count) + 1);
      });

      const listener = vi.fn();
      const unsub = increment.subscribe(listener);

      // Write-only atom value never changes (always null)
      increment.write();
      expect(listener).not.toHaveBeenCalled();

      unsub();
    });
  });
});
