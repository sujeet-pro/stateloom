import { atom, derived } from '@stateloom/atom';
import { toReadable, toWritable } from '@stateloom/svelte';

export const firstName = atom('Alice');
export const lastName = atom('Smith');
export const age = atom(30);

export const fullName = derived((get) => `${get(firstName)} ${get(lastName)}`);
export const isAdult = derived((get) => get(age) >= 18);
export const userSummary = derived(
  (get) => `${get(fullName)}, age ${String(get(age))} (${get(isAdult) ? 'adult' : 'minor'})`,
);

// Svelte store bridges
export const firstName$ = toWritable(firstName);
export const lastName$ = toWritable(lastName);
export const age$ = toWritable(age);
export const fullName$ = toReadable(fullName);
export const userSummary$ = toReadable(userSummary);
