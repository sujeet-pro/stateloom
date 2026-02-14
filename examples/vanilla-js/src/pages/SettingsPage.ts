import { renderProxyState } from '../components/ProxyState.js';
import { renderCodeBlock } from '../components/CodeBlock.js';
import stateCode from '../state/settings.ts?raw';
import componentCode from '../components/ProxyState.ts?raw';

export function settingsPage() {
  return {
    render(el: HTMLElement) {
      el.innerHTML = `
        <div class="sl-page-header">
          <h1>Proxy</h1>
          <p>Valtio-like mutable proxy with automatic tracking. Mutate objects directly and the reactivity system handles the rest.</p>
          <div class="sl-badges">
            <span class="sl-badge">@stateloom/proxy</span>
          </div>
        </div>
        <div class="sl-demo-card" id="settings-demo"></div>
        <div id="settings-code-blocks"></div>
        <div class="sl-info-box">
          <h3>How it works</h3>
          <ul>
            <li><code>observable(obj)</code> wraps an object in a reactive proxy.</li>
            <li><code>snapshot(proxy)</code> returns an immutable snapshot of the current state.</li>
            <li><code>subscribe(proxy, cb)</code> notifies when any property changes.</li>
            <li>Direct mutation (<code>proxy.key = value</code>) triggers reactive updates automatically.</li>
          </ul>
        </div>
      `;
      const demoEl = el.querySelector<HTMLDivElement>('#settings-demo');
      if (demoEl) renderProxyState(demoEl);
      const codeEl = el.querySelector<HTMLDivElement>('#settings-code-blocks');
      if (codeEl) {
        renderCodeBlock(codeEl, 'State Definition — state/settings.ts', stateCode);
        renderCodeBlock(codeEl, 'Component — ProxyState.ts', componentCode);
      }
    },
  };
}
