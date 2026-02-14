import { renderUserProfile } from '../components/UserProfile.js';
import { renderCodeBlock } from '../components/CodeBlock.js';
import stateCode from '../state/profile.ts?raw';
import componentCode from '../components/UserProfile.ts?raw';

export function profilePage() {
  return {
    render(el: HTMLElement) {
      el.innerHTML = `
        <div class="sl-page-header">
          <h1>Atom</h1>
          <p>Jotai-like bottom-up atoms with derived computations. Each atom is an independent reactive unit that can be composed into derived values.</p>
          <div class="sl-badges">
            <span class="sl-badge">@stateloom/atom</span>
          </div>
        </div>
        <div class="sl-demo-card" id="profile-demo"></div>
        <div id="profile-code-blocks"></div>
        <div class="sl-info-box">
          <h3>How it works</h3>
          <ul>
            <li><code>atom(initialValue)</code> creates an independent reactive atom.</li>
            <li><code>derived(fn)</code> computes a value from one or more atoms.</li>
            <li><code>atom.set(value)</code> updates the atom and triggers dependents.</li>
            <li>Atoms are composable — derived atoms can depend on other derived atoms.</li>
          </ul>
        </div>
      `;
      const demoEl = el.querySelector<HTMLDivElement>('#profile-demo');
      if (demoEl) renderUserProfile(demoEl);
      const codeEl = el.querySelector<HTMLDivElement>('#profile-code-blocks');
      if (codeEl) {
        renderCodeBlock(codeEl, 'State Definition — state/profile.ts', stateCode);
        renderCodeBlock(codeEl, 'Component — UserProfile.ts', componentCode);
      }
    },
  };
}
