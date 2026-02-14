import { renderCounter } from '../components/Counter.js';
import { renderCodeBlock } from '../components/CodeBlock.js';
import stateCode from '../state/counter.ts?raw';
import componentCode from '../components/Counter.ts?raw';

export function counterPage() {
  return {
    render(el: HTMLElement) {
      el.innerHTML = `
        <div class="sl-page-header">
          <h1>Signals & Computed</h1>
          <p>The reactive core of StateLoom. Signals hold values, computed signals derive from them, and batch groups multiple updates.</p>
          <div class="sl-badges">
            <span class="sl-badge">@stateloom/core</span>
          </div>
        </div>
        <div class="sl-demo-card" id="counter-demo"></div>
        <div id="counter-code-blocks"></div>
        <div class="sl-info-box">
          <h3>How it works</h3>
          <ul>
            <li><code>signal(0)</code> creates a reactive value that notifies subscribers.</li>
            <li><code>computed(fn)</code> derives a value that auto-updates.</li>
            <li><code>effect(fn)</code> runs a side effect when dependencies change.</li>
            <li><code>batch(fn)</code> groups updates into a single notification.</li>
          </ul>
        </div>
      `;
      const demoEl = el.querySelector<HTMLDivElement>('#counter-demo');
      if (demoEl) renderCounter(demoEl);
      const codeEl = el.querySelector<HTMLDivElement>('#counter-code-blocks');
      if (codeEl) {
        renderCodeBlock(codeEl, 'State Definition — state/counter.ts', stateCode);
        renderCodeBlock(codeEl, 'Component — Counter.ts', componentCode);
      }
    },
  };
}
