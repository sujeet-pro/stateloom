import { Counter } from '../components/Counter';
import { CodeBlock } from '../components/CodeBlock';
import stateCode from '../stores/counter.ts?raw';
import componentCode from '../components/Counter.tsx?raw';

export function CounterPage() {
  return (
    <div>
      <div class="sl-page-header">
        <h1>Signals & Computed</h1>
        <p>
          The reactive core of StateLoom. Signals hold values, computed signals derive from them,
          and effects react to changes automatically.
        </p>
        <div class="sl-badges">
          <span class="sl-badge">@stateloom/core</span>
          <span class="sl-badge">@stateloom/solid</span>
        </div>
      </div>

      <div class="sl-demo-card">
        <Counter />
      </div>

      <CodeBlock title="State Definition — stores/counter.ts" code={stateCode} />
      <CodeBlock title="Component — Counter.tsx" code={componentCode} />

      <div class="sl-info-box">
        <h3>How it works</h3>
        <ul>
          <li>
            <code>signal(0)</code> creates a reactive value that notifies subscribers on change.
          </li>
          <li>
            <code>computed(fn)</code> derives a value that auto-updates when dependencies change.
          </li>
          <li>
            <code>useSignal(sub)</code> bridges StateLoom's Subscribable interface to Solid's
            reactivity system.
          </li>
        </ul>
      </div>
    </div>
  );
}
