<script lang="ts">
  import hljs from 'highlight.js/lib/core';
  import typescript from 'highlight.js/lib/languages/typescript';
  import xml from 'highlight.js/lib/languages/xml';
  import 'highlight.js/styles/github-dark.min.css';

  hljs.registerLanguage('typescript', typescript);
  hljs.registerLanguage('xml', xml);

  function detectLanguage(title: string): string {
    if (/\.(vue|svelte|html)/.test(title)) return 'xml';
    return 'typescript';
  }

  let { title, code }: { title: string; code: string } = $props();

  let highlighted = $derived(hljs.highlight(code, { language: detectLanguage(title) }).value);
</script>

<details class="sl-code-block">
  <summary>{title}</summary>
  <pre><code>{@html highlighted}</code></pre>
</details>
