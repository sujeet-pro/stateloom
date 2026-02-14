import { ProxyState } from '../components/ProxyState';
import { CodeBlock } from '../components/CodeBlock';
import stateCode from '../stores/proxy-state.ts?raw';
import componentCode from '../components/ProxyState.tsx?raw';

export function SettingsPage() {
  return (
    <div>
      <div class="sl-page-header">
        <h1>Proxy (Valtio-style)</h1>
        <p>
          Mutable proxy objects with automatic snapshot tracking. Mutate state directly and read
          immutable snapshots for rendering.
        </p>
        <div class="sl-badges">
          <span class="sl-badge">@stateloom/proxy</span>
          <span class="sl-badge">@stateloom/solid</span>
        </div>
      </div>

      <div class="sl-demo-card">
        <ProxyState />
      </div>

      <CodeBlock title="State Definition — stores/proxy-state.ts" code={stateCode} />
      <CodeBlock title="Component — ProxyState.tsx" code={componentCode} />

      <div class="sl-info-box">
        <h3>How it works</h3>
        <ul>
          <li>
            <code>observable(obj)</code> wraps a plain object in a deeply reactive proxy.
          </li>
          <li>
            <code>snapshot(proxy)</code> returns an immutable point-in-time copy for safe reading.
          </li>
          <li>
            <code>subscribe(proxy, callback)</code> fires whenever any property on the proxy
            changes.
          </li>
        </ul>
      </div>
    </div>
  );
}
