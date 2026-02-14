import { useState, useEffect } from 'react';
import { createStore } from '@stateloom/store';
import { devtools, logger, inspect } from '@stateloom/devtools';
import type { InspectEvent } from '@stateloom/devtools';
import { useStore } from '@stateloom/react/store';
import { CodeBlock } from '../components/CodeBlock.js';
import componentCode from './DevToolsPage.tsx?raw';

type DemoState = {
  readonly count: number;
  readonly label: string;
  readonly increment: () => void;
  readonly decrement: () => void;
  readonly setLabel: (label: string) => void;
  readonly reset: () => void;
};

const dt = devtools<DemoState>({ name: 'DevTools Demo' });
const log = logger<DemoState>({ name: 'DevTools Demo', diff: true });

const demoStore = createStore<DemoState>(
  (set) => ({
    count: 0,
    label: 'Hello',
    increment: () => {
      set((s) => ({ count: s.count + 1 }));
    },
    decrement: () => {
      set((s) => ({ count: s.count - 1 }));
    },
    setLabel: (label: string) => {
      set({ label });
    },
    reset: () => {
      set({ count: 0, label: 'Hello' });
    },
  }),
  { middleware: [dt, log] },
);

export function DevToolsPage() {
  const { count, label, increment, decrement, setLabel, reset } = useStore(demoStore);
  const [events, setEvents] = useState<InspectEvent[]>([]);

  useEffect(() => {
    const unsub = inspect((event) => {
      setEvents((prev) => [...prev.slice(-19), event]);
    });
    return unsub;
  }, []);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-[28px] font-bold tracking-tight text-gray-800">DevTools</h1>
        <p className="mt-2 max-w-[600px] text-[15px] leading-relaxed text-gray-500">
          Connect to the Redux DevTools Extension for time-travel debugging, use the console logger
          for quick debugging, or build custom tooling with the inspect API.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/devtools
          </span>
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/store
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <h2 className="mb-4 text-base font-semibold text-gray-800">Store Controls</h2>

          <div className="mb-4 flex items-baseline gap-6">
            <div>
              <span className="text-sm text-gray-500">Count</span>
              <p className="text-3xl font-bold text-[#3451b2]">{count}</p>
            </div>
            <div>
              <span className="text-sm text-gray-500">Label</span>
              <p className="text-lg font-medium text-gray-900">{label}</p>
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
              className="rounded-md bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200"
              onClick={() => {
                setLabel(label === 'Hello' ? 'World' : 'Hello');
              }}
            >
              Toggle Label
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
          <h2 className="mb-3 text-base font-semibold text-gray-800">Inspect Events</h2>
          <p className="mb-3 text-xs text-gray-500">
            Live events captured by the <code className="rounded bg-gray-100 px-1">inspect()</code>{' '}
            API
          </p>
          <div className="max-h-64 overflow-y-auto rounded-md bg-gray-900 p-3">
            {events.length === 0 ? (
              <p className="text-sm text-gray-500">Interact with the store to see events...</p>
            ) : (
              events.map((event, i) => (
                <div
                  key={i}
                  className="border-b border-gray-800 py-1.5 font-mono text-xs text-green-400 last:border-0"
                >
                  <span className="text-gray-500">[{event.type}]</span>{' '}
                  <span className="text-yellow-400">{event.storeName}</span>
                  {'action' in event && event.action != null && (
                    <span className="text-cyan-400"> {event.action}</span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <CodeBlock title="Component — DevToolsPage.tsx" code={componentCode} />

      <div className="mt-6 rounded-lg border border-[#b8c8e8] bg-[#f0f4ff] p-5">
        <h3 className="mb-2 text-sm font-semibold text-[#1e3a5f]">How it works</h3>
        <ul className="mt-2 space-y-1.5 pl-5 text-sm text-[#2d4a6f]">
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              devtools(options)
            </code>{' '}
            connects to the Redux DevTools Extension for time-travel debugging, state inspection,
            and action replay.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              logger(options)
            </code>{' '}
            logs each state transition to the console with timestamps, action names, and optional
            diffs. Open your browser console to see the output.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              inspect(callback)
            </code>{' '}
            registers a global listener that receives events from all stores using the devtools
            middleware. Use it to build custom devtools panels.
          </li>
          <li>
            Middleware compose by passing an array to{' '}
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              {'{ middleware: [dt, log] }'}
            </code>
            . Each middleware wraps the <code>setState</code> pipeline.
          </li>
        </ul>
      </div>

      <div className="mt-4 rounded-lg border border-[#b8c8e8] bg-[#f0f4ff] p-5">
        <h3 className="mb-2 text-sm font-semibold text-[#1e3a5f]">Try it</h3>
        <p className="mt-1 text-sm text-[#2d4a6f]">
          Install the{' '}
          <a
            href="https://github.com/reduxjs/redux-devtools"
            className="font-medium underline"
            target="_blank"
            rel="noreferrer"
          >
            Redux DevTools Extension
          </a>{' '}
          to see full time-travel debugging. The inspect panel on the right shows events in
          real-time. Open the browser console for logger output.
        </p>
      </div>
    </div>
  );
}
