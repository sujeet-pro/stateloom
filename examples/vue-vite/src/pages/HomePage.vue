<script setup lang="ts">
import { RouterLink } from 'vue-router';

const examples = [
  {
    title: 'Signals & Computed',
    to: '/counter',
    packages: ['@stateloom/core', '@stateloom/vue'],
    description:
      'Reactive primitives with signal(), computed(), and effect(). The building blocks of all state management in StateLoom.',
  },
  {
    title: 'Store',
    to: '/todos',
    packages: ['@stateloom/store', '@stateloom/vue', '@stateloom/devtools', '@stateloom/persist'],
    description:
      'Zustand-like single-object store with actions, middleware composition, and Vue integration via useStore.',
  },
  {
    title: 'Atom',
    to: '/profile',
    packages: ['@stateloom/atom', '@stateloom/vue'],
    description:
      'Jotai-like bottom-up atoms with derived computations and useSignal hook.',
  },
  {
    title: 'Proxy',
    to: '/settings',
    packages: ['@stateloom/proxy', '@stateloom/vue'],
    description:
      'Valtio-like mutable proxy with automatic change tracking and snapshot-based reactivity.',
  },
] as const;
</script>

<template>
  <div>
    <div class="sl-page-header">
      <h1>StateLoom + Vue Examples</h1>
      <p>
        Interactive examples demonstrating every paradigm of the StateLoom state management SDK.
        Each page is a self-contained guide showing how to use the package with Vue.
      </p>
    </div>

    <div class="sl-home-grid">
      <RouterLink
        v-for="ex in examples"
        :key="ex.to"
        :to="ex.to"
        class="sl-home-card"
      >
        <h3>{{ ex.title }}</h3>
        <p>{{ ex.description }}</p>
        <div class="sl-badges">
          <span v-for="pkg in ex.packages" :key="pkg" class="sl-badge">{{ pkg }}</span>
        </div>
      </RouterLink>
    </div>
  </div>
</template>
