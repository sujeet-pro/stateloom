import { atom, derived } from '@stateloom/atom';

export const firstName = atom('Alice');
export const lastName = atom('Smith');
export const age = atom(30);

export const fullName = derived((get) => `${get(firstName)} ${get(lastName)}`);
export const isAdult = derived((get) => get(age) >= 18);

export const userSummary = derived(
  (get) => `${get(fullName)}, age ${String(get(age))} (${get(isAdult) ? 'adult' : 'minor'})`,
);
