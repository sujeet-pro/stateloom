import { createStore } from '@stateloom/store';
import { broadcast } from '@stateloom/tab-sync';
import { useStore } from '@stateloom/react/store';
import { CodeBlock } from '../components/CodeBlock.js';
import componentCode from './TabSyncPage.tsx?raw';

type SharedState = {
  readonly theme: 'light' | 'dark';
  readonly accentColor: string;
  readonly count: number;
  readonly setTheme: (theme: 'light' | 'dark') => void;
  readonly setAccentColor: (color: string) => void;
  readonly increment: () => void;
  readonly decrement: () => void;
};

const syncMw = broadcast<SharedState>({
  channel: 'stateloom-tab-sync-demo',
  filter: (state) => ({
    theme: state.theme,
    accentColor: state.accentColor,
    count: state.count,
  }),
});

const syncStore = createStore<SharedState>(
  (set) => ({
    theme: 'light',
    accentColor: '#6366f1',
    count: 0,
    setTheme: (theme: 'light' | 'dark') => {
      set({ theme });
    },
    setAccentColor: (color: string) => {
      set({ accentColor: color });
    },
    increment: () => {
      set((s) => ({ count: s.count + 1 }));
    },
    decrement: () => {
      set((s) => ({ count: s.count - 1 }));
    },
  }),
  { middleware: [syncMw] },
);

const ACCENT_COLORS = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#3b82f6',
  '#6366f1',
  '#8b5cf6',
  '#ec4899',
] as const;

export function TabSyncPage() {
  const { theme, accentColor, count, setTheme, setAccentColor, increment, decrement } =
    useStore(syncStore);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-[28px] font-bold tracking-tight text-gray-800">Tab Sync</h1>
        <p className="mt-2 max-w-[600px] text-[15px] leading-relaxed text-gray-500">
          Synchronize state across browser tabs using BroadcastChannel. Changes in one tab instantly
          appear in all other tabs with the same channel.
        </p>
        <div className="mt-3 flex gap-1.5">
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/tab-sync
          </span>
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/store
          </span>
        </div>
      </div>

      <div className="mb-6 rounded-lg border border-[#b8c8e8] bg-[#f0f4ff] p-5">
        <h3 className="mb-2 text-sm font-semibold text-[#1e3a5f]">Try it</h3>
        <p className="mt-1 text-sm text-[#2d4a6f]">
          Open this page in another browser tab, then change the theme, color, or counter. Both tabs
          stay in sync. The filter option controls which state keys are broadcast.
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-base font-semibold text-gray-800">Shared Preferences</h2>

        <div className="mb-6 grid grid-cols-3 gap-4">
          <div className="rounded-md bg-gray-50 p-4 text-center">
            <span className="text-xs font-medium tracking-wider text-gray-400 uppercase">
              Theme
            </span>
            <p className="mt-1 text-lg font-semibold capitalize text-gray-900">{theme}</p>
          </div>
          <div
            className="rounded-md p-4 text-center"
            style={{ backgroundColor: accentColor + '20' }}
          >
            <span className="text-xs font-medium tracking-wider text-gray-400 uppercase">
              Accent
            </span>
            <div
              className="mx-auto mt-1 h-6 w-6 rounded-full"
              style={{ backgroundColor: accentColor }}
            />
          </div>
          <div className="rounded-md bg-gray-50 p-4 text-center">
            <span className="text-xs font-medium tracking-wider text-gray-400 uppercase">
              Counter
            </span>
            <p className="mt-1 text-lg font-semibold text-gray-900">{count}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Theme</label>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setTheme('light');
                }}
                className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                  theme === 'light'
                    ? 'bg-[#3451b2] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Light
              </button>
              <button
                onClick={() => {
                  setTheme('dark');
                }}
                className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                  theme === 'dark'
                    ? 'bg-[#3451b2] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Dark
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Accent Color</label>
            <div className="flex flex-wrap gap-2">
              {ACCENT_COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => {
                    setAccentColor(color);
                  }}
                  className={`h-8 w-8 rounded-full transition-transform hover:scale-110 ${
                    accentColor === color ? 'ring-2 ring-offset-2 ring-gray-400' : ''
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Counter</label>
            <div className="flex items-center gap-3">
              <button
                onClick={decrement}
                className="rounded-md bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200"
              >
                -
              </button>
              <span className="min-w-[2rem] text-center text-lg font-semibold">{count}</span>
              <button
                onClick={increment}
                className="rounded-md bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>

      <CodeBlock title="Component — TabSyncPage.tsx" code={componentCode} />

      <div className="mt-6 rounded-lg border border-[#b8c8e8] bg-[#f0f4ff] p-5">
        <h3 className="mb-2 text-sm font-semibold text-[#1e3a5f]">How it works</h3>
        <ul className="mt-2 space-y-1.5 pl-5 text-sm text-[#2d4a6f]">
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              broadcast(options)
            </code>{' '}
            creates a middleware that sends state changes to other tabs via{' '}
            <code>BroadcastChannel</code>.
          </li>
          <li>
            The{' '}
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              channel
            </code>{' '}
            option names the broadcast channel. Only stores on the same channel synchronize.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              filter
            </code>{' '}
            controls which state keys are sent. Use it to exclude action functions or transient
            state.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              conflictResolution
            </code>{' '}
            supports <code>&apos;last-write-wins&apos;</code>, <code>&apos;timestamp&apos;</code>,
            or a custom resolver function.
          </li>
          <li>
            Gracefully degrades to a no-op in environments without BroadcastChannel (e.g., SSR).
          </li>
        </ul>
      </div>
    </div>
  );
}
