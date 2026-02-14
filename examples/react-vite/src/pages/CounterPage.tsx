import { useSignal } from '@stateloom/react';
import { batch } from '@stateloom/core';
import { count, doubled } from '../state/counter.js';
import { CodeBlock } from '../components/CodeBlock.js';
import stateCode from '../state/counter.ts?raw';
import componentCode from './CounterPage.tsx?raw';

export function CounterPage() {
  const value = useSignal(count);
  const double = useSignal(doubled);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-[28px] font-bold tracking-tight text-gray-800">Signals & Computed</h1>
        <p className="mt-2 max-w-[600px] text-[15px] leading-relaxed text-gray-500">
          The reactive core of StateLoom. Signals hold values, computed signals derive from them,
          and batch groups multiple updates into one notification.
        </p>
        <div className="mt-3 flex gap-1.5">
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/core
          </span>
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/react
          </span>
        </div>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-base font-semibold text-gray-800">Interactive Counter</h2>

        <div className="mb-6 flex items-baseline gap-6">
          <div>
            <span className="text-sm text-gray-500">Count</span>
            <p className="text-4xl font-bold text-[#3451b2]">{value}</p>
          </div>
          <div>
            <span className="text-sm text-gray-500">Doubled (computed)</span>
            <p className="text-4xl font-bold text-purple-600">{double}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            className="rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200"
            onClick={() => {
              count.set(value - 1);
            }}
          >
            - 1
          </button>
          <button
            className="rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200"
            onClick={() => {
              count.set(value + 1);
            }}
          >
            + 1
          </button>
          <button
            className="rounded-md bg-[#eff1fe] px-4 py-2 text-sm font-medium text-[#3451b2] transition-colors hover:bg-[#e0e4fc]"
            onClick={() => {
              batch(() => {
                for (let i = 0; i < 5; i++) {
                  count.set(count.get() + 1);
                }
              });
            }}
          >
            + 5 (batched)
          </button>
          <button
            className="rounded-md bg-red-50 px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-100"
            onClick={() => {
              count.set(0);
            }}
          >
            Reset
          </button>
        </div>
      </div>

      <CodeBlock title="State Definition — state/counter.ts" code={stateCode} />
      <CodeBlock title="Component — CounterPage.tsx" code={componentCode} />

      <div className="mt-6 rounded-lg border border-[#b8c8e8] bg-[#f0f4ff] p-5">
        <h3 className="mb-2 text-sm font-semibold text-[#1e3a5f]">How it works</h3>
        <ul className="mt-2 space-y-1.5 pl-5 text-sm text-[#2d4a6f]">
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              signal(0)
            </code>{' '}
            creates a reactive value that notifies subscribers when it changes.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              computed(fn)
            </code>{' '}
            derives a value that auto-updates when its dependencies change.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              batch(fn)
            </code>{' '}
            groups multiple signal updates into a single notification flush.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              useSignal(sub)
            </code>{' '}
            subscribes a React component to any <code>Subscribable&lt;T&gt;</code>.
          </li>
        </ul>
      </div>
    </div>
  );
}
