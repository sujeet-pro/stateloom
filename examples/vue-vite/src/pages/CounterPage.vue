<script setup lang="ts">
import Counter from '../components/Counter.vue';
import CodeBlock from '../components/CodeBlock.vue';
import stateCode from '../stores/counter.ts?raw';
import componentCode from '../components/Counter.vue?raw';
</script>
<template>
  <div>
    <div class="sl-page-header">
      <h1>Signals & Computed</h1>
      <p>The reactive core of StateLoom. Signals hold values, computed signals derive from them.</p>
      <div class="sl-badges">
        <span class="sl-badge">@stateloom/core</span>
        <span class="sl-badge">@stateloom/vue</span>
      </div>
    </div>
    <div class="sl-demo-card">
      <Counter />
    </div>
    <CodeBlock title="State Definition — stores/counter.ts" :code="stateCode" />
    <CodeBlock title="Component — Counter.vue" :code="componentCode" />
    <div class="sl-info-box">
      <h3>How it works</h3>
      <ul>
        <li><code>signal(0)</code> creates a reactive value.</li>
        <li><code>computed(fn)</code> derives a value that auto-updates.</li>
        <li><code>useSignal(sub)</code> bridges StateLoom signals to Vue refs.</li>
      </ul>
    </div>
  </div>
</template>
