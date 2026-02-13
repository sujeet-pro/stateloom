import { atom, derived } from '@stateloom/atom';

/**
 * User profile using the atom paradigm.
 * Demonstrates: atom, derived, fromObservable (consuming atoms as RxJS streams).
 */
export const nameAtom = atom('Alice');
export const ageAtom = atom(30);
export const emailAtom = atom('alice@example.com');

export const summaryAtom = derived(
  (get) => `${get(nameAtom)}, age ${String(get(ageAtom))} <${get(emailAtom)}>`,
);
