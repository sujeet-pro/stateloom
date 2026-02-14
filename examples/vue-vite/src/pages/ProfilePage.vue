<script setup lang="ts">
import UserProfile from '../components/UserProfile.vue';
import CodeBlock from '../components/CodeBlock.vue';
import stateCode from '../stores/user-atoms.ts?raw';
import componentCode from '../components/UserProfile.vue?raw';
</script>
<template>
  <div>
    <div class="sl-page-header">
      <h1>Atom</h1>
      <p>Jotai-like bottom-up atoms with derived computations. Each atom is an independent reactive unit.</p>
      <div class="sl-badges">
        <span class="sl-badge">@stateloom/atom</span>
        <span class="sl-badge">@stateloom/vue</span>
      </div>
    </div>
    <div class="sl-demo-card">
      <UserProfile />
    </div>
    <CodeBlock title="State Definition — stores/user-atoms.ts" :code="stateCode" />
    <CodeBlock title="Component — UserProfile.vue" :code="componentCode" />
    <div class="sl-info-box">
      <h3>How it works</h3>
      <ul>
        <li><code>atom(initialValue)</code> creates an independent reactive unit.</li>
        <li><code>derived(fn)</code> computes a value from one or more atoms, auto-tracking dependencies.</li>
        <li><code>useSignal(atom)</code> bridges any atom or derived atom to a Vue ref.</li>
      </ul>
    </div>
  </div>
</template>
