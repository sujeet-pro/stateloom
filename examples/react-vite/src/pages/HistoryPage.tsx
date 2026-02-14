import { createStore } from '@stateloom/store';
import { history } from '@stateloom/history';
import { useStore } from '@stateloom/react/store';
import { useSignal } from '@stateloom/react';
import { CodeBlock } from '../components/CodeBlock.js';
import componentCode from './HistoryPage.tsx?raw';

type DrawingState = {
  readonly items: readonly string[];
  readonly addItem: (item: string) => void;
  readonly removeLastItem: () => void;
  readonly clear: () => void;
};

const h = history<DrawingState>({ maxDepth: 50 });

const drawingStore = createStore<DrawingState>(
  (set) => ({
    items: [],
    addItem: (item: string) => {
      set((s) => ({ items: [...s.items, item] }));
    },
    removeLastItem: () => {
      set((s) => ({ items: s.items.slice(0, -1) }));
    },
    clear: () => {
      set({ items: [] });
    },
  }),
  { middleware: [h] },
);

const COLORS = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#6b7280',
] as const;

export function HistoryPage() {
  const { items, addItem, clear } = useStore(drawingStore);
  const canUndo = useSignal(h.canUndo);
  const canRedo = useSignal(h.canRedo);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-[28px] font-bold tracking-tight text-gray-800">History (Undo/Redo)</h1>
        <p className="mt-2 max-w-[600px] text-[15px] leading-relaxed text-gray-500">
          Snapshot-based undo/redo middleware. Records state before each change and provides
          reactive canUndo/canRedo signals to enable/disable buttons.
        </p>
        <div className="mt-3 flex gap-1.5">
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/history
          </span>
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/store
          </span>
        </div>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-base font-semibold text-gray-800">Color Palette Builder</h2>

        <div className="mb-4 flex flex-wrap gap-2">
          <button
            disabled={!canUndo}
            onClick={() => {
              h.undo();
            }}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              canUndo
                ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                : 'cursor-not-allowed bg-gray-50 text-gray-300'
            }`}
          >
            Undo
          </button>
          <button
            disabled={!canRedo}
            onClick={() => {
              h.redo();
            }}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              canRedo
                ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                : 'cursor-not-allowed bg-gray-50 text-gray-300'
            }`}
          >
            Redo
          </button>
          <button
            onClick={() => {
              clear();
              h.clear();
            }}
            className="rounded-md bg-red-50 px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-100"
          >
            Clear All
          </button>
        </div>

        <p className="mb-3 text-sm text-gray-500">Click a color to add it to your palette:</p>

        <div className="mb-6 flex flex-wrap gap-2">
          {COLORS.map((color) => (
            <button
              key={color}
              onClick={() => {
                addItem(color);
              }}
              className="h-10 w-10 rounded-lg border-2 border-white shadow-sm transition-transform hover:scale-110"
              style={{ backgroundColor: color }}
              title={`Add ${color}`}
            />
          ))}
        </div>

        <div className="min-h-[80px] rounded-md bg-gray-50 p-4">
          {items.length === 0 ? (
            <p className="text-center text-sm text-gray-400">
              Your palette is empty. Click colors above to build it.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {items.map((color, i) => (
                <div
                  key={i}
                  className="h-12 w-12 rounded-lg shadow-sm"
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
          )}
        </div>

        <p className="mt-3 text-xs text-gray-500">
          {items.length} color{items.length !== 1 ? 's' : ''} in palette
        </p>
      </div>

      <CodeBlock title="Component — HistoryPage.tsx" code={componentCode} />

      <div className="mt-6 rounded-lg border border-[#b8c8e8] bg-[#f0f4ff] p-5">
        <h3 className="mb-2 text-sm font-semibold text-[#1e3a5f]">How it works</h3>
        <ul className="mt-2 space-y-1.5 pl-5 text-sm text-[#2d4a6f]">
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              history(options)
            </code>{' '}
            creates a middleware that records a full state snapshot before each setState call.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              h.undo()
            </code>{' '}
            and{' '}
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              h.redo()
            </code>{' '}
            restore previous/next snapshots. The change flows through the full middleware chain.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              h.canUndo
            </code>{' '}
            and{' '}
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              h.canRedo
            </code>{' '}
            are reactive signals that update automatically. Use{' '}
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              useSignal(h.canUndo)
            </code>{' '}
            to bind them to React.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              maxDepth
            </code>{' '}
            limits the undo stack size. Oldest snapshots are discarded when exceeded.
          </li>
        </ul>
      </div>
    </div>
  );
}
