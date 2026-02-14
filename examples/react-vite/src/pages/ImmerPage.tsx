import { useState } from 'react';
import { createStore } from '@stateloom/store';
import { immer } from '@stateloom/immer';
import { useStore } from '@stateloom/react/store';
import { CodeBlock } from '../components/CodeBlock.js';
import componentCode from './ImmerPage.tsx?raw';

type Task = {
  readonly id: number;
  readonly title: string;
  readonly done: boolean;
  readonly tags: readonly string[];
};

type TaskState = {
  readonly tasks: readonly Task[];
  readonly nextId: number;
  readonly addTask: (title: string) => void;
  readonly toggleTask: (id: number) => void;
  readonly addTag: (id: number, tag: string) => void;
  readonly removeTag: (id: number, tag: string) => void;
  readonly removeTask: (id: number) => void;
};

const taskStore = createStore<TaskState>(
  immer((set) => ({
    tasks: [
      { id: 1, title: 'Learn StateLoom core signals', done: true, tags: ['learning'] },
      { id: 2, title: 'Try the immer middleware', done: false, tags: ['learning', 'middleware'] },
      { id: 3, title: 'Build an app', done: false, tags: ['project'] },
    ],
    nextId: 4,
    addTask: (title: string) => {
      set((draft) => {
        draft.tasks.push({ id: draft.nextId, title, done: false, tags: [] });
        draft.nextId++;
      });
    },
    toggleTask: (id: number) => {
      set((draft) => {
        const task = draft.tasks.find((t) => t.id === id);
        if (task) task.done = !task.done;
      });
    },
    addTag: (id: number, tag: string) => {
      set((draft) => {
        const task = draft.tasks.find((t) => t.id === id);
        if (task && !task.tags.includes(tag)) task.tags.push(tag);
      });
    },
    removeTag: (id: number, tag: string) => {
      set((draft) => {
        const task = draft.tasks.find((t) => t.id === id);
        if (task) {
          const idx = task.tags.indexOf(tag);
          if (idx !== -1) task.tags.splice(idx, 1);
        }
      });
    },
    removeTask: (id: number) => {
      set((draft) => {
        const idx = draft.tasks.findIndex((t) => t.id === id);
        if (idx !== -1) draft.tasks.splice(idx, 1);
      });
    },
  })),
);

export function ImmerPage() {
  const { tasks, addTask, toggleTask, addTag, removeTag, removeTask } = useStore(taskStore);
  const [newTitle, setNewTitle] = useState('');
  const [tagInputs, setTagInputs] = useState<Record<number, string>>({});

  const handleAdd = () => {
    const trimmed = newTitle.trim();
    if (trimmed === '') return;
    addTask(trimmed);
    setNewTitle('');
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-[28px] font-bold tracking-tight text-gray-800">Immer</h1>
        <p className="mt-2 max-w-[600px] text-[15px] leading-relaxed text-gray-500">
          Write mutable update logic using Immer&apos;s draft syntax. Under the hood, Immer produces
          immutable state via structural sharing. Great for deeply nested state.
        </p>
        <div className="mt-3 flex gap-1.5">
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/immer
          </span>
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/store
          </span>
        </div>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-base font-semibold text-gray-800">Task Manager</h2>

        <div className="mb-5 flex gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => {
              setNewTitle(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAdd();
            }}
            placeholder="Add a task..."
            className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-[#3451b2] focus:ring-1 focus:ring-[#3451b2] focus:outline-none"
          />
          <button
            onClick={handleAdd}
            className="rounded-md bg-[#3451b2] px-4 py-2 text-sm font-medium text-white hover:bg-[#2b4299]"
          >
            Add
          </button>
        </div>

        <div className="space-y-3">
          {tasks.map((task) => (
            <div key={task.id} className="rounded-md border border-gray-100 bg-gray-50 p-4">
              <div className="flex items-start gap-3">
                <button
                  onClick={() => {
                    toggleTask(task.id);
                  }}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                    task.done
                      ? 'border-green-500 bg-green-500 text-white'
                      : 'border-gray-300 hover:border-[#3451b2]'
                  }`}
                >
                  {task.done && (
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
                <div className="flex-1">
                  <span
                    className={`text-sm font-medium ${task.done ? 'text-gray-400 line-through' : 'text-gray-800'}`}
                  >
                    {task.title}
                  </span>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {task.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full bg-[#eff1fe] px-2 py-0.5 text-[11px] font-medium text-[#3451b2]"
                      >
                        {tag}
                        <button
                          onClick={() => {
                            removeTag(task.id, tag);
                          }}
                          className="text-[#3451b2]/50 hover:text-[#3451b2]"
                        >
                          &times;
                        </button>
                      </span>
                    ))}
                    <div className="inline-flex items-center">
                      <input
                        type="text"
                        value={tagInputs[task.id] ?? ''}
                        onChange={(e) => {
                          setTagInputs((prev) => ({ ...prev, [task.id]: e.target.value }));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const tag = (tagInputs[task.id] ?? '').trim();
                            if (tag !== '') {
                              addTag(task.id, tag);
                              setTagInputs((prev) => ({ ...prev, [task.id]: '' }));
                            }
                          }
                        }}
                        placeholder="+ tag"
                        className="w-16 rounded border border-dashed border-gray-300 px-1.5 py-0.5 text-[11px] focus:border-[#3451b2] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    removeTask(task.id);
                  }}
                  className="text-xs text-gray-400 hover:text-red-500"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <CodeBlock title="Component — ImmerPage.tsx" code={componentCode} />

      <div className="mt-6 rounded-lg border border-[#b8c8e8] bg-[#f0f4ff] p-5">
        <h3 className="mb-2 text-sm font-semibold text-[#1e3a5f]">How it works</h3>
        <ul className="mt-2 space-y-1.5 pl-5 text-sm text-[#2d4a6f]">
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              immer(creator)
            </code>{' '}
            wraps the store creator so <code>set()</code> accepts a draft callback:{' '}
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              {'set(draft => { draft.count++ })'}
            </code>
            .
          </li>
          <li>
            Nested mutations like <code>draft.tasks[0].tags.push(&apos;new&apos;)</code> work
            naturally. Immer handles immutable state production behind the scenes.
          </li>
          <li>
            You can also pass plain{' '}
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              {'set({ count: 0 })'}
            </code>{' '}
            objects, which bypass Immer with zero overhead.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              produceState(store, recipe)
            </code>{' '}
            applies Immer drafts from outside the creator, useful for external updates.
          </li>
        </ul>
      </div>
    </div>
  );
}
