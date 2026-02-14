import { createMemo } from 'solid-js';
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

type CodeBlockProps = {
  title: string;
  code: string;
};

export function CodeBlock(props: CodeBlockProps) {
  const highlighted = createMemo(
    () => hljs.highlight(props.code, { language: detectLanguage(props.title) }).value,
  );

  return (
    <details class="sl-code-block">
      <summary>{props.title}</summary>
      <pre>
        <code innerHTML={highlighted()} />
      </pre>
    </details>
  );
}
