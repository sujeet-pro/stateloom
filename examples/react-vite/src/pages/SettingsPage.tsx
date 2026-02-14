import { useSnapshot } from '@stateloom/react/proxy';
import { settings } from '../state/settings.js';
import { CodeBlock } from '../components/CodeBlock.js';
import stateCode from '../state/settings.ts?raw';
import componentCode from './SettingsPage.tsx?raw';

export function SettingsPage() {
  const snap = useSnapshot(settings);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-[28px] font-bold tracking-tight text-gray-800">Proxy</h1>
        <p className="mt-2 max-w-[600px] text-[15px] leading-relaxed text-gray-500">
          Valtio-like mutable proxy state. Mutate the object directly and the UI updates
          automatically. useSnapshot provides an immutable snapshot for rendering.
        </p>
        <div className="mt-3 flex gap-1.5">
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/proxy
          </span>
          <span className="rounded-full bg-[#eff1fe] px-2.5 py-0.5 text-xs font-medium text-[#3451b2]">
            @stateloom/react
          </span>
        </div>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-base font-semibold text-gray-800">App Settings</h2>

        <div className="mb-6 grid grid-cols-3 gap-4">
          <div className="rounded-md bg-gray-50 p-4 text-center">
            <span className="text-xs font-medium tracking-wider text-gray-400 uppercase">
              Theme
            </span>
            <p className="mt-1 text-lg font-semibold capitalize text-gray-900">{snap.theme}</p>
          </div>
          <div className="rounded-md bg-gray-50 p-4 text-center">
            <span className="text-xs font-medium tracking-wider text-gray-400 uppercase">
              Font Size
            </span>
            <p className="mt-1 text-lg font-semibold text-gray-900">{snap.fontSize}px</p>
          </div>
          <div className="rounded-md bg-gray-50 p-4 text-center">
            <span className="text-xs font-medium tracking-wider text-gray-400 uppercase">
              Notifications
            </span>
            <p
              className={`mt-1 text-lg font-semibold ${snap.notifications ? 'text-green-600' : 'text-red-500'}`}
            >
              {snap.notifications ? 'On' : 'Off'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            className="rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200"
            onClick={() => {
              settings.theme = settings.theme === 'light' ? 'dark' : 'light';
            }}
          >
            Toggle Theme
          </button>
          <button
            className="rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200"
            onClick={() => {
              settings.fontSize += 2;
            }}
          >
            Font +
          </button>
          <button
            className="rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200"
            onClick={() => {
              settings.fontSize -= 2;
            }}
          >
            Font -
          </button>
          <button
            className="rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200"
            onClick={() => {
              settings.notifications = !settings.notifications;
            }}
          >
            Toggle Notifications
          </button>
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-5">
        <h3 className="mb-2 text-sm font-semibold text-gray-700">Current State (snapshot)</h3>
        <pre className="rounded-md bg-gray-900 p-4 text-sm text-green-400">
          {JSON.stringify(snap, null, 2)}
        </pre>
      </div>

      <CodeBlock title="State Definition — state/settings.ts" code={stateCode} />
      <CodeBlock title="Component — SettingsPage.tsx" code={componentCode} />

      <div className="mt-6 rounded-lg border border-[#b8c8e8] bg-[#f0f4ff] p-5">
        <h3 className="mb-2 text-sm font-semibold text-[#1e3a5f]">How it works</h3>
        <ul className="mt-2 space-y-1.5 pl-5 text-sm text-[#2d4a6f]">
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              observable(obj)
            </code>{' '}
            wraps an object with a Proxy that tracks mutations automatically.
          </li>
          <li>
            Mutate directly:{' '}
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              settings.theme = &apos;dark&apos;
            </code>
            . No action creators or set functions needed.
          </li>
          <li>
            <code className="rounded bg-[rgba(27,68,126,0.1)] px-1 py-0.5 font-mono text-xs">
              useSnapshot(proxy)
            </code>{' '}
            returns an immutable snapshot for React rendering. The component re-renders only when
            accessed properties change.
          </li>
          <li>The proxy paradigm is great for simple state that feels like plain JavaScript.</li>
        </ul>
      </div>
    </div>
  );
}
