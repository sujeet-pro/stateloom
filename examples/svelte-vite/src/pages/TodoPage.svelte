<script lang="ts">
  import TodoList from '../lib/TodoList.svelte';
  import CodeBlock from '../lib/CodeBlock.svelte';
  import stateCode from '../lib/stores/todo-store.ts?raw';
  import componentCode from '../lib/TodoList.svelte?raw';
</script>

<div>
  <div class="sl-page-header">
    <h1>Store</h1>
    <p>A Zustand-like single-object store with actions defined inside the creator function. This example also composes devtools and persist middleware.</p>
    <div class="sl-badges">
      <span class="sl-badge">@stateloom/store</span>
      <span class="sl-badge">@stateloom/svelte</span>
      <span class="sl-badge sl-badge--mw">@stateloom/devtools</span>
      <span class="sl-badge sl-badge--mw">@stateloom/persist</span>
    </div>
  </div>
  <div class="sl-demo-card">
    <TodoList />
  </div>
  <CodeBlock title="State Definition — stores/todo-store.ts" code={stateCode} />
  <CodeBlock title="Component — TodoList.svelte" code={componentCode} />
  <div class="sl-info-box">
    <h3>How it works</h3>
    <ul>
      <li><code>createStore(creator, options)</code> creates a store with state + actions. The <code>set</code> function accepts partial state or an updater function.</li>
      <li><code>toReadable(store)</code> bridges the store to Svelte's store contract for <code>$</code>-syntax reactivity.</li>
      <li><code>devtools()</code> middleware connects to Redux DevTools for state inspection.</li>
      <li><code>persist()</code> middleware saves state to storage. Todos survive page reloads.</li>
      <li><code>partialize</code> option picks which state keys to persist (excluding action functions).</li>
    </ul>
  </div>
  <div class="sl-try-box">
    <h3>Try it</h3>
    <p>Add some todos, then refresh the page. Your todos will still be there thanks to the persist middleware. Open the browser console to see the devtools output.</p>
  </div>
</div>
