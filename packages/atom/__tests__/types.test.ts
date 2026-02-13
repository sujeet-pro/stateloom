import { describe, it, expectTypeOf } from 'vitest';
import { atom, derived, writableAtom, atomFamily, createAtomScope } from '../src/index.js';
import type { Atom, ReadonlyAtom, AtomScope, AtomGetter, AtomSetter } from '../src/index.js';

describe('type inference', () => {
  it('atom infers type from initial value', () => {
    const count = atom(0);
    expectTypeOf(count).toExtend<Atom<number>>();
    expectTypeOf(count.get()).toBeNumber();

    const name = atom('Alice');
    expectTypeOf(name).toExtend<Atom<string>>();
    expectTypeOf(name.get()).toBeString();
  });

  it('atom accepts explicit generic', () => {
    type User = {
      name: string;
      age: number;
    };
    const user = atom<User | null>(null);
    expectTypeOf(user).toExtend<Atom<User | null>>();
    expectTypeOf(user.get()).toEqualTypeOf<User | null>();
  });

  it('derived infers return type', () => {
    const count = atom(0);
    const doubled = derived((get) => get(count) * 2);
    expectTypeOf(doubled).toExtend<ReadonlyAtom<number>>();
    expectTypeOf(doubled.get()).toBeNumber();
  });

  it('derived with string return', () => {
    const name = atom('Alice');
    const greeting = derived((get) => `Hello, ${get(name)}!`);
    expectTypeOf(greeting.get()).toBeString();
  });

  it('writableAtom with null read returns WritableAtom<unknown, ...>', () => {
    const count = atom(0);
    const increment = writableAtom(null, (get, set) => {
      set(count, get(count) + 1);
    });
    expectTypeOf(increment.get()).toBeUnknown();
    expectTypeOf<typeof increment.write>().toBeFunction();
  });

  it('writableAtom with read function infers value type', () => {
    const celsius = atom(0);
    const fahrenheit = writableAtom(
      (get) => (get(celsius) * 9) / 5 + 32,
      (_get, set, f: number) => {
        set(celsius, ((f - 32) * 5) / 9);
      },
    );
    expectTypeOf(fahrenheit.get()).toBeNumber();
  });

  it('writableAtom write function accepts typed arguments', () => {
    const count = atom(0);
    const add = writableAtom(null, (_get, set, amount: number) => {
      set(count, amount);
    });
    // This should compile — correct arg type
    add.write(5);
  });

  it('writableAtom write function returns typed result', () => {
    const count = atom(0);
    const getAndSet = writableAtom(null, (get, set, value: number) => {
      const prev = get(count);
      set(count, value);
      return prev;
    });
    expectTypeOf(getAndSet.write(5)).toBeNumber();
  });

  it('atomFamily preserves atom type', () => {
    const counter = atomFamily((_id: string) => atom(0));
    const instance = counter('a');
    expectTypeOf(instance).toExtend<Atom<number>>();
  });

  it('AtomScope interface types', () => {
    const scope = createAtomScope();
    expectTypeOf(scope).toExtend<AtomScope>();

    const count = atom(0);
    expectTypeOf(scope.get(count)).toBeNumber();
  });

  it('atom has set and update but not write', () => {
    const count = atom(0);
    expectTypeOf<typeof count.set>().toBeFunction();
    expectTypeOf<typeof count.update>().toBeFunction();
    expectTypeOf(count).not.toHaveProperty('write');
  });

  it('derived atom has no set, update, or write', () => {
    const count = atom(0);
    const doubled = derived((get) => get(count) * 2);
    expectTypeOf(doubled).not.toHaveProperty('set');
    expectTypeOf(doubled).not.toHaveProperty('update');
    expectTypeOf(doubled).not.toHaveProperty('write');
  });

  it('AtomGetter type accepts atoms', () => {
    // This is a compile-time check
    const _getter: AtomGetter = <V>(a: {
      get(): V;
      subscribe(cb: (value: V) => void): () => void;
    }) => a.get();
    expectTypeOf(_getter).toExtend<AtomGetter>();
  });

  it('AtomSetter type accepts atoms', () => {
    const _setter: AtomSetter = <V>(a: Atom<V>, value: V) => {
      a.set(value);
    };
    expectTypeOf(_setter).toExtend<AtomSetter>();
  });
});
