import { useMemo } from 'react';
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
  readonly title: string;
  readonly code: string;
};

export function CodeBlock({ title, code }: CodeBlockProps) {
  const highlighted = useMemo(
    () => hljs.highlight(code, { language: detectLanguage(title) }).value,
    [code, title],
  );

  return (
    <details className="mt-4 overflow-hidden rounded-lg border border-gray-200">
      <summary className="flex cursor-pointer items-center gap-2 bg-gray-50 px-4 py-2.5 text-[13px] font-semibold text-gray-700 select-none [&::-webkit-details-marker]:hidden">
        <svg
          className="h-3 w-3 text-gray-400 transition-transform [[open]>&]:rotate-90"
          viewBox="0 0 12 12"
          fill="currentColor"
        >
          <path d="M4.5 2l5 4-5 4V2z" />
        </svg>
        {title}
      </summary>
      <pre className="overflow-x-auto border-t border-gray-200 bg-[#292b30] p-4 font-mono text-[13px] leading-relaxed text-[#c9d1d9]">
        <code dangerouslySetInnerHTML={{ __html: highlighted }} />
      </pre>
    </details>
  );
}
