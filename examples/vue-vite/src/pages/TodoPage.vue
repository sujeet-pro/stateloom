<script setup lang="ts">
import TodoList from '../components/TodoList.vue';
import CodeBlock from '../components/CodeBlock.vue';
import stateCode from '../stores/todo-store.ts?raw';
import componentCode from '../components/TodoList.vue?raw';
</script>
<template>
  <div>
    <div class="sl-page-header">
      <h1>Store</h1>
      <p>Zustand-like single-object store with actions, selectors, and middleware composition.</p>
      <div class="sl-badges">
        <span class="sl-badge">@stateloom/store</span>
        <span class="sl-badge">@stateloom/vue</span>
        <span class="sl-badge sl-badge--mw">@stateloom/devtools</span>
        <span class="sl-badge sl-badge--mw">@stateloom/persist</span>
      </div>
    </div>
    <div class="sl-demo-card">
      <TodoList />
    </div>
    <CodeBlock title="State Definition — stores/todo-store.ts" :code="stateCode" />
    <CodeBlock title="Component — TodoList.vue" :code="componentCode" />
    <div class="sl-info-box">
      <h3>How it works</h3>
      <ul>
        <li><code>createStore(initializer, options)</code> creates a store with actions and middleware.</li>
        <li><code>useStore(store)</code> returns a reactive ref that updates on every state change.</li>
        <li>Middleware like <code>devtools</code> and <code>persist</code> compose via the <code>middleware</code> option.</li>
      </ul>
    </div>
  </div>
</template>
