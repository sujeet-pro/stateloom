import { effect } from '@stateloom/core';
import { nameAtom, ageAtom, summaryAtom } from '../state/profile.js';

/**
 * Render the user profile section.
 * Demonstrates: atom, derived atom.
 */
export function renderUserProfile(root: HTMLElement): void {
  root.innerHTML = `
    <section>
      <h2>User Profile (Atoms + Derived)</h2>
      <div class="profile-field">
        <label>Name:</label>
        <input id="name-input" type="text" />
      </div>
      <div class="profile-field">
        <label>Age:</label>
        <input id="age-input" type="number" />
      </div>
      <p>Summary: <strong id="summary-val"></strong></p>
    </section>
  `;

  const nameInput = root.querySelector<HTMLInputElement>('#name-input');
  const ageInput = root.querySelector<HTMLInputElement>('#age-input');
  const summaryEl = root.querySelector<HTMLElement>('#summary-val');

  if (!nameInput || !ageInput || !summaryEl) {
    throw new Error('Missing user profile elements');
  }

  // Seed inputs from atom values
  nameInput.value = nameAtom.get();
  ageInput.value = String(ageAtom.get());

  // Two-way binding via atom set
  nameInput.addEventListener('input', () => {
    nameAtom.set(nameInput.value);
  });

  ageInput.addEventListener('input', () => {
    const n = parseInt(ageInput.value, 10);
    if (!Number.isNaN(n)) ageAtom.set(n);
  });

  // Derived atom drives the summary display
  effect(() => {
    summaryEl.textContent = summaryAtom.get();
    return undefined;
  });
}
