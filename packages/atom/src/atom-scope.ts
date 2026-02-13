import { signal, computed, effect, batch } from '@stateloom/core';
import type { Signal, Subscribable } from '@stateloom/core';
import type { Atom, AnyReadableAtom, AtomScope, AtomGetter, AtomSetter } from './types.js';
import { lookupConfig, isRegisteredAtom, ATOM_KIND } from './internals.js';

/**
 * AtomScope implementation. Lazily creates core signals/computed
 * for each atom on first access, caching them in a WeakMap.
 */
class AtomScopeImpl implements AtomScope {
  readonly #signals = new WeakMap<object, Subscribable<unknown>>();

  /**
   * Resolve an atom to its underlying core signal/computed within this scope.
   * Creates the signal lazily on first access.
   */
  resolve<T>(atom: AnyReadableAtom<T>): Subscribable<T> {
    const existing = this.#signals.get(atom);
    // SAFETY: The WeakMap stores Subscribable<unknown>, but each entry was created
    // from the same atom's config with matching type T. We recover T here.
    if (existing !== undefined) return existing as Subscribable<T>;

    // SAFETY: Atom instances are objects; the cast to `object` is safe because
    // all atom types (AtomImpl, DerivedImpl, WritableAtomImpl) are class instances.
    // The isRegisteredAtom check uses the object identity in the WeakMap.
    if (!isRegisteredAtom(atom as object)) {
      return atom;
    }

    const config = lookupConfig(atom as object);
    let sub: Subscribable<unknown>;

    switch (config.kind) {
      case ATOM_KIND.BASE: {
        sub = signal(config.init);
        break;
      }
      case ATOM_KIND.DERIVED: {
        const getter = this.#makeGetter();
        sub = computed(() => config.read(getter));
        break;
      }
      case ATOM_KIND.WRITABLE: {
        if (config.read !== null) {
          const readFn = config.read;
          const getter = this.#makeGetter();
          sub = computed(() => readFn(getter));
        } else {
          // Write-only atom: value is always null
          sub = signal(null);
        }
        break;
      }
    }

    this.#signals.set(atom, sub);
    // SAFETY: `sub` was constructed from the atom's config which produces values
    // of type T. The local variable is Subscribable<unknown> because the switch
    // branches create different signal types, but all produce T-valued subscribables.
    return sub as Subscribable<T>;
  }

  /**
   * Resolve a base atom to its underlying writable signal.
   * Throws if the atom is not a base atom.
   */
  resolveSignal<T>(atom: Atom<T>): Signal<T> {
    // SAFETY: Base atoms (created by atom()) are always backed by a core signal.
    // The resolve() method returns a Subscribable<T>, but for base atoms the
    // underlying subscribable is specifically a Signal<T> with set() capability.
    return this.resolve(atom) as Signal<T>;
  }

  get<T>(atom: AnyReadableAtom<T>): T {
    return this.resolve(atom).get();
  }

  set<T>(atom: Atom<T>, value: T): void {
    this.resolveSignal(atom).set(value);
  }

  sub<T>(atom: AnyReadableAtom<T>, callback: (value: T) => void): () => void {
    const subscribable = this.resolve(atom);

    // Use effect to eagerly track and notify for all atom types.
    // Core's computed.subscribe() is lazy (only fires during .get()),
    // so we use effect to pull the value and call the callback.
    let prevValue: T | undefined;
    let isFirst = true;
    return effect(() => {
      const value = subscribable.get();
      if (isFirst) {
        isFirst = false;
        prevValue = value;
        return undefined;
      }
      if (!Object.is(prevValue, value)) {
        prevValue = value;
        callback(value);
      }
      return undefined;
    });
  }

  /** Create a getter function bound to this scope. */
  #makeGetter(): AtomGetter {
    // SAFETY: AtomGetter accepts Subscribable<V>, and AnyReadableAtom<V> extends
    // Subscribable<V>. The cast is needed because resolve() expects AnyReadableAtom,
    // but the getter contract accepts any Subscribable (for interop with core signals).
    return <V>(a: Subscribable<V>): V => this.resolve(a as AnyReadableAtom<V>).get();
  }

  /** Create a setter function bound to this scope. */
  makeSetter(): AtomSetter {
    const setter: AtomSetter = <V>(atom: Atom<V>, value: V): void => {
      batch(() => {
        this.resolveSignal(atom).set(value);
      });
    };
    return setter;
  }

  /** Create a getter and setter pair bound to this scope. */
  makeGetterSetter(): { get: AtomGetter; set: AtomSetter } {
    return { get: this.#makeGetter(), set: this.makeSetter() };
  }
}

// ---- Default scope ----

let defaultScope: AtomScopeImpl | undefined;

/**
 * Get the default global atom scope.
 * Creates it lazily on first access.
 *
 * @internal
 */
export function getDefaultScope(): AtomScopeImpl {
  defaultScope ??= new AtomScopeImpl();
  return defaultScope;
}

/**
 * Create a new isolated atom scope.
 *
 * Each scope maintains its own set of atom values. Changes in one scope
 * do not affect another. Use scopes for SSR isolation (one scope per
 * server request) or for testing.
 *
 * @returns A new atom scope.
 *
 * @example
 * ```typescript
 * import { atom, createAtomScope } from '@stateloom/atom';
 *
 * const countAtom = atom(0);
 *
 * const scope1 = createAtomScope();
 * const scope2 = createAtomScope();
 *
 * scope1.set(countAtom, 10);
 * scope2.set(countAtom, 20);
 *
 * scope1.get(countAtom); // 10
 * scope2.get(countAtom); // 20
 * countAtom.get();       // 0 — default scope unchanged
 * ```
 *
 * @remarks
 * - Scopes are lightweight — they only allocate signals when an atom is first accessed.
 * - Signals are cached per-atom in a `WeakMap`, so repeated access is O(1).
 * - When the scope is garbage collected, all its signals are collected too.
 *
 * @see {@link AtomScope} for the scope interface
 */
export function createAtomScope(): AtomScope {
  return new AtomScopeImpl();
}
