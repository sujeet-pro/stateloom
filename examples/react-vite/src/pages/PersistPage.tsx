import { useState } from 'react';
import { createStore } from '@stateloom/store';
import { persist, localStorageBackend, sessionStorageBackend } from '@stateloom/persist';
import { useStore } from '@stateloom/react/store';
import { CodeBlock } from '../components/CodeBlock.js';
import componentCode from './PersistPage.tsx?raw';

/* ── localStorage store ──────────────────────────── */

type NotesState = {
  readonly notes: readonly string[];
  readonly addNote: (note: string) => void;
  readonly removeNote: (index: number) => void;
  readonly clearNotes: () => void;
};

const notesPersist = persist<NotesState>({
  key: 'stateloom-persist-demo-notes',
  storage: localStorageBackend(),
  partialize: (s) => ({ notes: s.notes }),
});

const notesStore = createStore<NotesState>(
  (set) => ({
    notes: [],
    addNote: (note: string) => {
      set((s) => ({ notes: [...s.notes, note] }));
    },
    removeNote: (index: number) => {
      set((s) => ({ notes: s.notes.filter((_, i) => i !== index) }));
    },
    clearNotes: () => {
      set({ notes: [] });
    },
  }),
  { middleware: [notesPersist] },
);

/* ── sessionStorage store ────────────────────────── */

type FormState = {
  readonly name: string;
  readonly email: string;
  readonly message: string;
  readonly setField: (field: 'name' | 'email' | 'message', value: string) => void;
  readonly clearForm: () => void;
};

const formPersist = persist<FormState>({
  key: 'stateloom-persist-demo-form',
  storage: sessionStorageBackend(),
  partialize: (s) => ({ name: s.name, email: s.email, message: s.message }),
});

const formStore = createStore<FormState>(
  (set) => ({
    name: '',
    email: '',
    message: '',
    setField: (field: 'name' | 'email' | 'message', value: string) => {
      set({ [field]: value });
    },
    clearForm: () => {
      set({ name: '', email: '', message: '' });
    },
  }),
  { middleware: [formPersist] },
);

export function PersistPage() {
  const { notes, addNote, removeNote, clearNotes } = useStore(notesStore);
  const { name, email, message, setField, clearForm } = useStore(formStore);
  const [noteText, setNoteText] = useState('');

  const handleAddNote = () => {
    const trimmed = noteText.trim();
    if (trimmed === '') return;
    addNote(trimmed);
    setNoteText('');
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-[28px] font-bold tracking-tight text-gray-800">Persist</h1>
        <p className="mt-2 max-w-[600px] text-[15px] leading-relaxed text-gray-500">
          Persist state to storage backends that survive page reloads. StateLoom includes
          localStorage, sessionStorage, IndexedDB, cookie, and in-memory adapters.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/persist
          </span>
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/store
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* localStorage example */}
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <div className="mb-1 flex items-center gap-2">
            <h2 className="text-base font-semibold text-gray-800">Notes</h2>
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-medium text-green-700">
              localStorage
            </span>
          </div>
          <p className="mb-4 text-xs text-gray-500">
            Persists across page reloads and browser restarts.
          </p>

          <div className="mb-3 flex gap-2">
            <input
              type="text"
              value={noteText}
              onChange={(e) => {
                setNoteText(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddNote();
              }}
              placeholder="Add a note..."
              className="flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-[#3451b2] focus:ring-1 focus:ring-[#3451b2] focus:outline-none"
            />
            <button
              onClick={handleAddNote}
              className="rounded-md bg-[#3451b2] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#2b4299]"
            >
              Add
            </button>
          </div>

          {notes.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">No notes yet.</p>
          ) : (
            <ul className="space-y-1.5">
              {notes.map((note, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-700"
                >
                  <span>{note}</span>
                  <button
                    onClick={() => {
                      removeNote(i);
                    }}
                    className="text-xs text-gray-400 hover:text-red-500"
                  >
                    &times;
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button onClick={clearNotes} className="mt-3 text-xs text-gray-400 hover:text-red-500">
            Clear all notes
          </button>
        </div>

        {/* sessionStorage example */}
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <div className="mb-1 flex items-center gap-2">
            <h2 className="text-base font-semibold text-gray-800">Contact Form</h2>
            <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-[10px] font-medium text-yellow-700">
              sessionStorage
            </span>
          </div>
          <p className="mb-4 text-xs text-gray-500">
            Persists during the tab session. Cleared when the tab is closed.
          </p>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setField('name', e.target.value);
                }}
                className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-[#3451b2] focus:ring-1 focus:ring-[#3451b2] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setField('email', e.target.value);
                }}
                className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-[#3451b2] focus:ring-1 focus:ring-[#3451b2] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Message</label>
              <textarea
                value={message}
                onChange={(e) => {
                  setField('message', e.target.value);
                }}
                rows={3}
                className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-[#3451b2] focus:ring-1 focus:ring-[#3451b2] focus:outline-none"
              />
            </div>
          </div>

          <button onClick={clearForm} className="mt-3 text-xs text-gray-400 hover:text-red-500">
            Clear form
          </button>
        </div>
      </div>

      <CodeBlock title="Component — PersistPage.tsx" code={componentCode} />

      <div className="mt-6 rounded-lg border border-[#b8c8e8] bg-[#f0f4ff] p-5">
        <h3 className="mb-2 text-sm font-semibold text-[#1e3a5f]">Try it</h3>
        <p className="mt-1 text-sm text-[#2d4a6f]">
          Add some notes and fill in the form, then refresh the page. Notes (localStorage) will
          persist. The form (sessionStorage) will also persist until you close the tab.
        </p>
      </div>

      <div className="mt-4 rounded-lg border border-[#b8c8e8] bg-[#f0f4ff] p-5">
        <h3 className="mb-2 text-sm font-semibold text-[#1e3a5f]">How it works</h3>
        <ul className="mt-2 space-y-1.5 pl-5 text-sm text-[#2d4a6f]">
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              persist(options)
            </code>{' '}
            creates a middleware that saves state to the chosen storage backend on every change.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              storage
            </code>{' '}
            accepts any <code>StorageAdapter</code>. Built-in options:{' '}
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              localStorageBackend()
            </code>
            ,{' '}
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              sessionStorageBackend()
            </code>
            ,{' '}
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              indexedDBStorage()
            </code>
            ,{' '}
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              cookieStorage()
            </code>
            ,{' '}
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              memoryStorage()
            </code>
            .
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              partialize
            </code>{' '}
            picks which state keys to persist. Always exclude action functions.
          </li>
          <li>
            State is loaded from storage during <code>init</code> and merged into the store.
          </li>
        </ul>
      </div>
    </div>
  );
}
