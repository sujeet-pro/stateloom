import { useState, useCallback } from 'react';
import { createStore } from '@stateloom/store';
import { telemetry } from '@stateloom/telemetry';
import type { StateChangeMetadata } from '@stateloom/telemetry';
import { useStore } from '@stateloom/react/store';
import { CodeBlock } from '../components/CodeBlock.js';
import componentCode from './TelemetryPage.tsx?raw';

type MetricEntry = {
  readonly timestamp: string;
  readonly action: string;
  readonly durationMs: number;
  readonly changeCount: number;
};

type CounterState = {
  readonly count: number;
  readonly name: string;
  readonly increment: () => void;
  readonly decrement: () => void;
  readonly incrementBy: (n: number) => void;
  readonly setName: (name: string) => void;
  readonly reset: () => void;
};

let metricsListener: ((entry: MetricEntry) => void) | undefined;

const t = telemetry<CounterState>({
  onInit: (_state, meta) => {
    metricsListener?.({
      timestamp: meta.timestamp,
      action: 'INIT',
      durationMs: 0,
      changeCount: 0,
    });
  },
  onStateChange: (meta: StateChangeMetadata<CounterState>) => {
    const keys = Object.keys(meta.partial).filter(
      (k) => typeof meta.partial[k as keyof CounterState] !== 'function',
    );
    metricsListener?.({
      timestamp: meta.timestamp,
      action: keys.length > 0 ? `set:${keys.join(',')}` : 'set',
      durationMs: meta.durationMs,
      changeCount: meta.changeCount,
    });
  },
});

const counterStore = createStore<CounterState>(
  (set) => ({
    count: 0,
    name: 'default',
    increment: () => {
      set((s) => ({ count: s.count + 1 }));
    },
    decrement: () => {
      set((s) => ({ count: s.count - 1 }));
    },
    incrementBy: (n: number) => {
      set((s) => ({ count: s.count + n }));
    },
    setName: (name: string) => {
      set({ name });
    },
    reset: () => {
      set({ count: 0, name: 'default' });
    },
  }),
  { middleware: [t] },
);

export function TelemetryPage() {
  const { count, name, increment, decrement, incrementBy, setName, reset } = useStore(counterStore);
  const [metrics, setMetrics] = useState<MetricEntry[]>([]);
  const [enabled, setEnabled] = useState(true);

  metricsListener = useCallback((entry: MetricEntry) => {
    setMetrics((prev) => [...prev.slice(-29), entry]);
  }, []);

  const toggleEnabled = () => {
    const next = !enabled;
    setEnabled(next);
    t.setEnabled(next);
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-[28px] font-bold tracking-tight text-gray-800">Telemetry</h1>
        <p className="mt-2 max-w-[600px] text-[15px] leading-relaxed text-gray-500">
          Track state changes, measure update durations, and monitor subscriptions. Telemetry is
          observational and never blocks state updates.
        </p>
        <div className="mt-3 flex gap-1.5">
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/telemetry
          </span>
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/store
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-800">Store Controls</h2>
            <button
              onClick={toggleEnabled}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                enabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
              }`}
            >
              Telemetry {enabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="mb-4 space-y-2">
            <div className="flex items-baseline gap-4">
              <span className="text-sm text-gray-500">Count</span>
              <span className="text-3xl font-bold text-[#3451b2]">{count}</span>
            </div>
            <div className="flex items-baseline gap-4">
              <span className="text-sm text-gray-500">Name</span>
              <span className="text-lg font-medium text-gray-900">{name}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              className="rounded-md bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200"
              onClick={decrement}
            >
              - 1
            </button>
            <button
              className="rounded-md bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200"
              onClick={increment}
            >
              + 1
            </button>
            <button
              className="rounded-md bg-[#eff1fe] px-3 py-1.5 text-sm font-medium text-[#3451b2] hover:bg-[#e0e4fc]"
              onClick={() => {
                incrementBy(10);
              }}
            >
              + 10
            </button>
            <button
              className="rounded-md bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200"
              onClick={() => {
                setName(name === 'default' ? 'custom' : 'default');
              }}
            >
              Toggle Name
            </button>
            <button
              className="rounded-md bg-red-50 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-100"
              onClick={reset}
            >
              Reset
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-800">Metrics Log</h2>
            <button
              onClick={() => {
                setMetrics([]);
              }}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              Clear
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto rounded-md bg-gray-900 p-3">
            {metrics.length === 0 ? (
              <p className="text-sm text-gray-500">Interact with the store to see metrics...</p>
            ) : (
              <table className="w-full font-mono text-xs">
                <thead>
                  <tr className="text-gray-500">
                    <th className="pb-1 text-left">#</th>
                    <th className="pb-1 text-left">Action</th>
                    <th className="pb-1 text-right">Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.map((m, i) => (
                    <tr key={i} className="border-t border-gray-800 text-green-400">
                      <td className="py-1 text-gray-500">{m.changeCount}</td>
                      <td className="py-1 text-cyan-400">{m.action}</td>
                      <td className="py-1 text-right text-yellow-400">
                        {m.durationMs.toFixed(2)}ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      <CodeBlock title="Component — TelemetryPage.tsx" code={componentCode} />

      <div className="mt-6 rounded-lg border border-[#b8c8e8] bg-[#f0f4ff] p-5">
        <h3 className="mb-2 text-sm font-semibold text-[#1e3a5f]">How it works</h3>
        <ul className="mt-2 space-y-1.5 pl-5 text-sm text-[#2d4a6f]">
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              telemetry(options)
            </code>{' '}
            creates an observational middleware that tracks state changes, subscriptions, and
            errors.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              onStateChange
            </code>{' '}
            receives metadata including prev/next state, duration, and a running change count.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              {'t.setEnabled(false)'}
            </code>{' '}
            disables all callbacks without removing the middleware. The store is unaffected.
          </li>
          <li>
            All callbacks are wrapped in try/catch. Telemetry errors never block state updates.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              filter
            </code>{' '}
            option controls which changes trigger the callback (e.g., only when count changes).
          </li>
        </ul>
      </div>
    </div>
  );
}
