import { effect } from '@stateloom/core';
import {
  count,
  doubled,
  quadrupled,
  increment,
  decrement,
  reset,
  incrementBy,
} from '../state/counter.js';

/**
 * Render the counter section.
 * Demonstrates: signal, computed, effect, batch.
 */
export function renderCounter(root: HTMLElement): void {
  root.innerHTML = `
    <section>
      <h2>Counter (Signals + Computed + Batch)</h2>
      <p>Count: <span class="value" id="count-val"></span></p>
      <p>Doubled: <span id="doubled-val"></span></p>
      <p>Quadrupled: <span id="quad-val"></span></p>
      <div>
        <button id="dec-btn">-1</button>
        <button id="inc-btn">+1</button>
        <button id="inc5-btn">+5 (batched)</button>
        <button id="reset-btn">Reset</button>
      </div>
    </section>
  `;

  const countEl = root.querySelector<HTMLSpanElement>('#count-val');
  const doubledEl = root.querySelector<HTMLSpanElement>('#doubled-val');
  const quadEl = root.querySelector<HTMLSpanElement>('#quad-val');

  if (!countEl || !doubledEl || !quadEl) {
    throw new Error('Missing counter display elements');
  }

  // Reactively update DOM when signals change
  effect(() => {
    countEl.textContent = String(count.get());
    return undefined;
  });

  effect(() => {
    doubledEl.textContent = String(doubled.get());
    return undefined;
  });

  effect(() => {
    quadEl.textContent = String(quadrupled.get());
    return undefined;
  });

  root.querySelector('#inc-btn')?.addEventListener('click', increment);
  root.querySelector('#dec-btn')?.addEventListener('click', decrement);
  root.querySelector('#reset-btn')?.addEventListener('click', reset);
  root.querySelector('#inc5-btn')?.addEventListener('click', () => {
    incrementBy(5);
  });
}
