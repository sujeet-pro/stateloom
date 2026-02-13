import { atom, derived } from '@stateloom/atom';

/** Atom-based user profile. */
export const nameAtom = atom('Alice');
export const ageAtom = atom(30);

export const summaryAtom = derived((get) => `${get(nameAtom)}, age ${String(get(ageAtom))}`);
