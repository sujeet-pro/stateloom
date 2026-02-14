<script lang="ts">
  import ProxyState from '../lib/ProxyState.svelte';
  import CodeBlock from '../lib/CodeBlock.svelte';
  import stateCode from '../lib/stores/proxy-state.ts?raw';
  import componentCode from '../lib/ProxyState.svelte?raw';
</script>

<div>
  <div class="sl-page-header">
    <h1>Proxy</h1>
    <p>Valtio-like mutable proxy state. Mutate the object directly and the UI updates automatically. Snapshots provide immutable views for rendering.</p>
    <div class="sl-badges">
      <span class="sl-badge">@stateloom/proxy</span>
      <span class="sl-badge">@stateloom/svelte</span>
    </div>
  </div>
  <div class="sl-demo-card">
    <ProxyState />
  </div>
  <CodeBlock title="State Definition — stores/proxy-state.ts" code={stateCode} />
  <CodeBlock title="Component — ProxyState.svelte" code={componentCode} />
  <div class="sl-info-box">
    <h3>How it works</h3>
    <ul>
      <li><code>observable(obj)</code> wraps an object with a Proxy that tracks mutations automatically.</li>
      <li>Mutate directly: <code>settings.theme = 'dark'</code>. No action creators or set functions needed.</li>
      <li><code>snapshot(proxy)</code> returns an immutable snapshot. <code>subscribe(proxy, cb)</code> fires on any change.</li>
      <li>The proxy paradigm is great for simple state that feels like plain JavaScript.</li>
    </ul>
  </div>
</div>
