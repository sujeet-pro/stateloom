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

export function renderCodeBlock(container: HTMLElement, title: string, code: string): void {
  const highlighted = hljs.highlight(code, { language: detectLanguage(title) }).value;
  const details = document.createElement('details');
  details.className = 'sl-code-block';
  details.innerHTML = `
    <summary>${escapeHtml(title)}</summary>
    <pre><code>${highlighted}</code></pre>
  `;
  container.appendChild(details);
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
