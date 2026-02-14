<script setup lang="ts">
import ProxyState from '../components/ProxyState.vue';
import CodeBlock from '../components/CodeBlock.vue';
import stateCode from '../stores/proxy-state.ts?raw';
import componentCode from '../components/ProxyState.vue?raw';
</script>
<template>
  <div>
    <div class="sl-page-header">
      <h1>Proxy</h1>
      <p>Valtio-like mutable proxy state. Mutate directly, read via immutable snapshots.</p>
      <div class="sl-badges">
        <span class="sl-badge">@stateloom/proxy</span>
        <span class="sl-badge">@stateloom/vue</span>
      </div>
    </div>
    <div class="sl-demo-card">
      <ProxyState />
    </div>
    <CodeBlock title="State Definition — stores/proxy-state.ts" :code="stateCode" />
    <CodeBlock title="Component — ProxyState.vue" :code="componentCode" />
    <div class="sl-info-box">
      <h3>How it works</h3>
      <ul>
        <li><code>observable(obj)</code> wraps an object in a deeply-reactive proxy.</li>
        <li><code>snapshot(proxy)</code> returns an immutable, structurally-shared copy for reading.</li>
        <li><code>subscribe(proxy, callback)</code> fires on every mutation, enabling Vue reactivity bridges.</li>
      </ul>
    </div>
  </div>
</template>
