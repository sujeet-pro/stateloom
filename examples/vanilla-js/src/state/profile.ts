import { atom, derived } from '@stateloom/atom';

/** User profile using the atom paradigm. */
export const nameAtom = atom('Alice');
export const ageAtom = atom(30);

export const summaryAtom = derived((get) => `${get(nameAtom)}, age ${String(get(ageAtom))}`);
