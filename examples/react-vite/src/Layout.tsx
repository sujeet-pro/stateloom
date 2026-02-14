import { NavLink, Outlet } from 'react-router-dom';

const DOCS_BASE = '/stateloom';

const NAV_GROUPS = [
  {
    label: 'Getting Started',
    items: [{ to: '/', label: 'Home' }],
  },
  {
    label: 'Core Primitives',
    items: [{ to: '/counter', label: 'Signals & Computed' }],
  },
  {
    label: 'Paradigm Adapters',
    items: [
      { to: '/todos', label: 'Store' },
      { to: '/profile', label: 'Atom' },
      { to: '/settings', label: 'Proxy' },
    ],
  },
  {
    label: 'Middleware',
    items: [
      { to: '/devtools', label: 'DevTools' },
      { to: '/persist', label: 'Persist' },
      { to: '/history', label: 'History (Undo/Redo)' },
      { to: '/immer', label: 'Immer' },
      { to: '/tab-sync', label: 'Tab Sync' },
      { to: '/telemetry', label: 'Telemetry' },
    ],
  },
] as const;

function GithubIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className="h-5 w-5">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

export function Layout() {
  return (
    <>
      {/* ── Header ── */}
      <header className="fixed top-0 right-0 left-0 z-50 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-6">
        <div className="flex items-center gap-6">
          <a
            href={DOCS_BASE + '/'}
            className="flex items-center gap-2 text-base font-semibold text-gray-800 no-underline hover:text-[#3451b2]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              className="h-6 w-6 text-[#3451b2]"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h7" />
            </svg>
            StateLoom
          </a>
          <nav className="hidden items-center gap-1 md:flex">
            <a
              href={DOCS_BASE + '/guide/getting-started'}
              className="rounded-md px-3 py-1 text-sm font-medium text-gray-500 no-underline hover:bg-gray-50 hover:text-[#3451b2]"
            >
              Guide
            </a>
            <a
              href={DOCS_BASE + '/api/core/'}
              className="rounded-md px-3 py-1 text-sm font-medium text-gray-500 no-underline hover:bg-gray-50 hover:text-[#3451b2]"
            >
              API
            </a>
            <a
              href={DOCS_BASE + '/architecture/design-philosophy'}
              className="rounded-md px-3 py-1 text-sm font-medium text-gray-500 no-underline hover:bg-gray-50 hover:text-[#3451b2]"
            >
              Architecture
            </a>
            <a
              href={DOCS_BASE + '/contributing/'}
              className="rounded-md px-3 py-1 text-sm font-medium text-gray-500 no-underline hover:bg-gray-50 hover:text-[#3451b2]"
            >
              Contributing
            </a>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="https://github.com/stateloom/stateloom"
            target="_blank"
            rel="noreferrer"
            className="text-gray-400 transition-colors hover:text-gray-700"
          >
            <GithubIcon />
          </a>
        </div>
      </header>

      {/* ── Layout ── */}
      <div className="flex min-h-screen pt-16">
        {/* ── Sidebar ── */}
        <aside className="fixed top-16 bottom-0 left-0 hidden w-[252px] overflow-y-auto border-r border-gray-200 bg-white px-5 py-6 md:block">
          <nav>
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="mb-5">
                <h3 className="mb-1 px-2 text-[11px] font-bold tracking-[0.08em] text-gray-800 uppercase">
                  {group.label}
                </h3>
                <ul className="m-0 list-none space-y-0.5 p-0">
                  {group.items.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        className={({ isActive }) =>
                          `block rounded px-2 py-1 text-sm no-underline transition-colors ${
                            isActive
                              ? 'font-semibold text-[#3451b2]'
                              : 'text-gray-500 hover:bg-gray-50 hover:text-[#3451b2]'
                          }`
                        }
                      >
                        {item.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        {/* ── Content ── */}
        <main className="min-w-0 flex-1 px-12 py-8 md:ml-[252px]">
          <div className="mx-auto max-w-[740px]">
            <Outlet />
          </div>
        </main>
      </div>
    </>
  );
}
