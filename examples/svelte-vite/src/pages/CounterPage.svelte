<script lang="ts">
  import Counter from '../lib/Counter.svelte';
  import CodeBlock from '../lib/CodeBlock.svelte';
  import stateCode from '../lib/stores/counter.ts?raw';
  import componentCode from '../lib/Counter.svelte?raw';
</script>

<div>
  <div class="sl-page-header">
    <h1>Signals & Computed</h1>
    <p>The reactive core of StateLoom. Signals hold values, computed signals derive from them.</p>
    <div class="sl-badges">
      <span class="sl-badge">@stateloom/core</span>
      <span class="sl-badge">@stateloom/svelte</span>
    </div>
  </div>
  <div class="sl-demo-card">
    <Counter />
  </div>
  <CodeBlock title="State Definition — stores/counter.ts" code={stateCode} />
  <CodeBlock title="Component — Counter.svelte" code={componentCode} />
  <div class="sl-info-box">
    <h3>How it works</h3>
    <ul>
      <li><code>signal(0)</code> creates a reactive value.</li>
      <li><code>computed(fn)</code> derives a value that auto-updates.</li>
      <li>StateLoom signals implement Svelte's store contract — use with <code>$</code> prefix.</li>
    </ul>
  </div>
</div>
