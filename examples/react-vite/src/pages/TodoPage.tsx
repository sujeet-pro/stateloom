import { useState } from 'react';
import { useStore } from '@stateloom/react/store';
import { todoStore } from '../state/todos.js';
import { CodeBlock } from '../components/CodeBlock.js';
import stateCode from '../state/todos.ts?raw';
import componentCode from './TodoPage.tsx?raw';

export function TodoPage() {
  const { items, add, toggle, remove } = useStore(todoStore);
  const [text, setText] = useState('');

  const handleAdd = () => {
    const trimmed = text.trim();
    if (trimmed === '') return;
    add(trimmed);
    setText('');
  };

  const done = items.filter((i) => i.done).length;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-[28px] font-bold tracking-tight text-gray-800">Store</h1>
        <p className="mt-2 max-w-[600px] text-[15px] leading-relaxed text-gray-500">
          A Zustand-like single-object store with actions defined inside the creator function. This
          example also composes logger and persist middleware.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/store
          </span>
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/react
          </span>
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
            @stateloom/devtools (logger)
          </span>
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
            @stateloom/persist (localStorage)
          </span>
        </div>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-base font-semibold text-gray-800">Todo List</h2>

        <div className="mb-4 flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAdd();
            }}
            placeholder="Add a todo..."
            className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-[#3451b2] focus:ring-1 focus:ring-[#3451b2] focus:outline-none"
          />
          <button
            onClick={handleAdd}
            className="rounded-md bg-[#3451b2] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2b4299]"
          >
            Add
          </button>
        </div>

        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-400">No todos yet. Add one above.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-2.5">
                <button
                  onClick={() => {
                    toggle(item.id);
                  }}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                    item.done
                      ? 'border-green-500 bg-green-500 text-white'
                      : 'border-gray-300 hover:border-[#3451b2]'
                  }`}
                >
                  {item.done && (
                    <svg
                      className="h-3 w-3"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={3}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
                <span
                  className={`flex-1 text-sm ${item.done ? 'text-gray-400 line-through' : 'text-gray-700'}`}
                >
                  {item.text}
                </span>
                <button
                  onClick={() => {
                    remove(item.id);
                  }}
                  className="rounded px-2 py-1 text-xs text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 text-sm text-gray-500">
          {done}/{items.length} completed
        </div>
      </div>

      <CodeBlock title="State Definition — state/todos.ts" code={stateCode} />
      <CodeBlock title="Component — TodoPage.tsx" code={componentCode} />

      <div className="mt-6 rounded-lg border border-[#b8c8e8] bg-[#f0f4ff] p-5">
        <h3 className="mb-2 text-sm font-semibold text-[#1e3a5f]">How it works</h3>
        <ul className="mt-2 space-y-1.5 pl-5 text-sm text-[#2d4a6f]">
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              createStore(creator, options)
            </code>{' '}
            creates a store with state + actions. The <code>set</code> function accepts partial
            state or an updater function.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              useStore(store)
            </code>{' '}
            subscribes the component and re-renders on any state change.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              logger()
            </code>{' '}
            middleware logs prev/next state and diffs to the browser console.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              persist()
            </code>{' '}
            middleware saves state to localStorage. Todos survive page reloads.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              partialize
            </code>{' '}
            option picks which state keys to persist (excluding action functions).
          </li>
        </ul>
      </div>

      <div className="mt-4 rounded-lg border border-[#b8c8e8] bg-[#f0f4ff] p-5">
        <h3 className="mb-2 text-sm font-semibold text-[#1e3a5f]">Try it</h3>
        <p className="mt-1 text-sm text-[#2d4a6f]">
          Add some todos, then refresh the page. Your todos will still be there thanks to the
          persist middleware with localStorage. Open the browser console to see the logger output.
        </p>
      </div>
    </div>
  );
}
