import { Component, computed, input } from '@angular/core';
import hljs from 'highlight.js/lib/core';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';

hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('xml', xml);

function detectLanguage(title: string): string {
  if (/\.(vue|svelte|html)/.test(title)) return 'xml';
  return 'typescript';
}

@Component({
  selector: 'app-code-block',
  standalone: true,
  template: `
    <details class="sl-code-block">
      <summary>{{ title() }}</summary>
      <pre><code [innerHTML]="highlighted()"></code></pre>
    </details>
  `,
})
export class CodeBlockComponent {
  title = input.required<string>();
  code = input.required<string>();

  highlighted = computed(
    () => hljs.highlight(this.code(), { language: detectLanguage(this.title()) }).value,
  );
}
