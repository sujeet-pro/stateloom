import { useAtom } from '@stateloom/react/atom';
import { useSignal } from '@stateloom/react';
import { nameAtom, ageAtom, summaryAtom } from '../state/profile.js';
import { CodeBlock } from '../components/CodeBlock.js';
import stateCode from '../state/profile.ts?raw';
import componentCode from './ProfilePage.tsx?raw';

export function ProfilePage() {
  const [name, setName] = useAtom(nameAtom);
  const [age, setAge] = useAtom(ageAtom);
  const summary = useSignal(summaryAtom);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-[28px] font-bold tracking-tight text-gray-800">Atom</h1>
        <p className="mt-2 max-w-[600px] text-[15px] leading-relaxed text-gray-500">
          Jotai-like bottom-up atoms for fine-grained state. Each atom is independent, and derived
          atoms automatically recompute when their dependencies change.
        </p>
        <div className="mt-3 flex gap-1.5">
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/atom
          </span>
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/react
          </span>
        </div>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-base font-semibold text-gray-800">User Profile</h2>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
              }}
              className="w-full max-w-xs rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-[#3451b2] focus:ring-1 focus:ring-[#3451b2] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Age</label>
            <input
              type="number"
              value={age}
              onChange={(e) => {
                const n = parseInt(e.target.value, 10);
                if (!Number.isNaN(n)) setAge(n);
              }}
              className="w-full max-w-xs rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-[#3451b2] focus:ring-1 focus:ring-[#3451b2] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-6 rounded-md bg-gray-50 p-4">
          <span className="text-xs font-medium tracking-wider text-gray-400 uppercase">
            Derived summary
          </span>
          <p className="mt-1 text-lg font-semibold text-gray-900">{summary}</p>
        </div>
      </div>

      <CodeBlock title="State Definition — state/profile.ts" code={stateCode} />
      <CodeBlock title="Component — ProfilePage.tsx" code={componentCode} />

      <div className="mt-6 rounded-lg border border-[#b8c8e8] bg-[#f0f4ff] p-5">
        <h3 className="mb-2 text-sm font-semibold text-[#1e3a5f]">How it works</h3>
        <ul className="mt-2 space-y-1.5 pl-5 text-sm text-[#2d4a6f]">
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              atom(initialValue)
            </code>{' '}
            creates a standalone reactive value. Unlike store, atoms are independent primitives.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              derived(fn)
            </code>{' '}
            creates a read-only atom that derives from other atoms via the{' '}
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              get
            </code>{' '}
            accessor.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              useAtom(atom)
            </code>{' '}
            returns a <code>[value, setter]</code> tuple, similar to React&apos;s useState.
          </li>
          <li>
            Derived atoms are <strong>lazy</strong>: they only recompute when accessed after a
            dependency changes.
          </li>
        </ul>
      </div>
    </div>
  );
}
