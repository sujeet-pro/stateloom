<script setup lang="ts">
import { computed } from 'vue';
import hljs from 'highlight.js/lib/core';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import 'highlight.js/styles/github-dark.min.css';

hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('xml', xml);

const props = defineProps<{ title: string; code: string }>();

function detectLanguage(title: string): string {
  if (/\.(vue|svelte|html)/.test(title)) return 'xml';
  return 'typescript';
}

const highlighted = computed(
  () => hljs.highlight(props.code, { language: detectLanguage(props.title) }).value,
);
</script>
<template>
  <details class="sl-code-block">
    <summary>{{ title }}</summary>
    <pre><code v-html="highlighted"></code></pre>
  </details>
</template>
