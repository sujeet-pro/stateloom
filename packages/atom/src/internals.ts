import type { AtomGetter, AtomSetter } from './types.js';

// ---- Atom kind constants ----

/** @internal Atom kind discriminator values. */
export const ATOM_KIND = {
  BASE: 'base',
  DERIVED: 'derived',
  WRITABLE: 'writable',
} as const;

/** @internal */
export type AtomKind = (typeof ATOM_KIND)[keyof typeof ATOM_KIND];

// ---- Internal atom configuration ----

/** @internal Configuration for a base (writable) atom. */
export type BaseAtomConfig = {
  readonly kind: typeof ATOM_KIND.BASE;
  readonly init: unknown;
};

/** @internal Configuration for a derived (read-only) atom. */
export type DerivedAtomConfig = {
  readonly kind: typeof ATOM_KIND.DERIVED;
  readonly read: (get: AtomGetter) => unknown;
};

/** @internal Configuration for a writable derived atom. */
export type WritableAtomInternalConfig = {
  readonly kind: typeof ATOM_KIND.WRITABLE;
  readonly read: ((get: AtomGetter) => unknown) | null;
  readonly write: (get: AtomGetter, set: AtomSetter, ...args: unknown[]) => unknown;
};

/** @internal Union of all internal atom configs. */
export type InternalAtomConfig = BaseAtomConfig | DerivedAtomConfig | WritableAtomInternalConfig;

// ---- Config registry ----

/** Maps atom instances to their internal configurations. */
const configRegistry = new WeakMap<object, InternalAtomConfig>();

/**
 * Register an atom instance with its internal configuration.
 *
 * @internal
 */
export function registerAtom(atom: object, config: InternalAtomConfig): void {
  configRegistry.set(atom, config);
}

/**
 * Look up the internal configuration for an atom instance.
 * Throws if the object is not a registered atom.
 *
 * @internal
 */
export function lookupConfig(atom: object): InternalAtomConfig {
  const config = configRegistry.get(atom);
  if (config === undefined) {
    throw new Error('Invalid atom: object is not a registered atom');
  }
  return config;
}

/**
 * Check whether an object is a registered atom.
 *
 * @internal
 */
export function isRegisteredAtom(value: object): boolean {
  return configRegistry.has(value);
}
