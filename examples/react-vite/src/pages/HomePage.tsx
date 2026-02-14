import { Link } from 'react-router-dom';

const EXAMPLES = [
  {
    title: 'Signals & Computed',
    to: '/counter',
    packages: ['@stateloom/core', '@stateloom/react'],
    description:
      'Reactive primitives with signal(), computed(), and batch(). The building blocks of all state management in StateLoom.',
  },
  {
    title: 'Store',
    to: '/todos',
    packages: ['@stateloom/store', '@stateloom/react', '@stateloom/devtools', '@stateloom/persist'],
    description:
      'Zustand-like single-object store with actions, middleware composition, and React integration via useStore.',
  },
  {
    title: 'Atom',
    to: '/profile',
    packages: ['@stateloom/atom', '@stateloom/react'],
    description: 'Jotai-like bottom-up atoms with derived computations and useAtom hook.',
  },
  {
    title: 'Proxy',
    to: '/settings',
    packages: ['@stateloom/proxy', '@stateloom/react'],
    description: 'Valtio-like mutable proxy with automatic change tracking and useSnapshot hook.',
  },
  {
    title: 'DevTools',
    to: '/devtools',
    packages: ['@stateloom/devtools'],
    description: 'Redux DevTools Extension integration, console logger, and custom inspect API.',
  },
  {
    title: 'Persist',
    to: '/persist',
    packages: ['@stateloom/persist'],
    description:
      'Persist state across page reloads with localStorage, sessionStorage, or IndexedDB backends.',
  },
  {
    title: 'History (Undo/Redo)',
    to: '/history',
    packages: ['@stateloom/history'],
    description: 'Snapshot-based undo/redo middleware with reactive canUndo/canRedo signals.',
  },
  {
    title: 'Immer',
    to: '/immer',
    packages: ['@stateloom/immer'],
    description: 'Write mutable update logic with Immer draft syntax instead of spread operators.',
  },
  {
    title: 'Tab Sync',
    to: '/tab-sync',
    packages: ['@stateloom/tab-sync'],
    description: 'Synchronize state across browser tabs via BroadcastChannel.',
  },
  {
    title: 'Telemetry',
    to: '/telemetry',
    packages: ['@stateloom/telemetry'],
    description: 'Track state changes, measure update durations, and monitor subscriptions.',
  },
] as const;

export function HomePage() {
  return (
    <div>
      <div className="mb-10">
        <h1 className="text-[28px] font-bold tracking-tight text-gray-800">StateLoom Examples</h1>
        <p className="mt-3 max-w-[600px] text-[15px] leading-relaxed text-gray-500">
          Interactive examples demonstrating every layer of the StateLoom state management SDK. Each
          page is a self-contained guide showing how to use the package with React.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {EXAMPLES.map((ex) => (
          <Link
            key={ex.to}
            to={ex.to}
            className="group rounded-lg border border-gray-200 bg-white p-5 transition-all hover:border-[#3451b2]/30 hover:shadow-md"
          >
            <h3 className="text-base font-semibold text-gray-900 group-hover:text-[#3451b2]">
              {ex.title}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-gray-500">{ex.description}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {ex.packages.map((pkg) => (
                <span
                  key={pkg}
                  className="rounded-full bg-[#eff1fe] px-2 py-0.5 text-[11px] font-medium text-[#3451b2]"
                >
                  {pkg}
                </span>
              ))}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
