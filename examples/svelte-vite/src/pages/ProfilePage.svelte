<script lang="ts">
  import UserProfile from '../lib/UserProfile.svelte';
  import CodeBlock from '../lib/CodeBlock.svelte';
  import stateCode from '../lib/stores/user-atoms.ts?raw';
  import componentCode from '../lib/UserProfile.svelte?raw';
</script>

<div>
  <div class="sl-page-header">
    <h1>Atom</h1>
    <p>Jotai-like bottom-up atoms for fine-grained state. Each atom is independent, and derived atoms automatically recompute when their dependencies change.</p>
    <div class="sl-badges">
      <span class="sl-badge">@stateloom/atom</span>
      <span class="sl-badge">@stateloom/svelte</span>
    </div>
  </div>
  <div class="sl-demo-card">
    <UserProfile />
  </div>
  <CodeBlock title="State Definition — stores/user-atoms.ts" code={stateCode} />
  <CodeBlock title="Component — UserProfile.svelte" code={componentCode} />
  <div class="sl-info-box">
    <h3>How it works</h3>
    <ul>
      <li><code>atom(initialValue)</code> creates a standalone reactive value. Unlike store, atoms are independent primitives.</li>
      <li><code>derived(fn)</code> creates a read-only atom that derives from other atoms via the <code>get</code> accessor.</li>
      <li><code>toReadable(atom)</code> and <code>toWritable(atom)</code> bridge atoms to Svelte's store contract for <code>$</code>-syntax.</li>
      <li>Derived atoms are <strong>lazy</strong>: they only recompute when accessed after a dependency changes.</li>
    </ul>
  </div>
</div>
