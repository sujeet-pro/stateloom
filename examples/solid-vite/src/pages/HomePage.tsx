import { A } from '@solidjs/router';

const CARDS = [
  {
    to: '/counter',
    title: 'Signals & Computed',
    description:
      'Reactive primitives from @stateloom/core. Create signals, derive computed values, and watch them update automatically.',
    badge: '@stateloom/core',
  },
  {
    to: '/todos',
    title: 'Store (Zustand-style)',
    description:
      'Single-object store with actions, middleware composition, DevTools integration, and persistence.',
    badge: '@stateloom/store',
  },
  {
    to: '/profile',
    title: 'Atom (Jotai-style)',
    description:
      'Bottom-up atoms with derived computations. Each piece of state is independent and composable.',
    badge: '@stateloom/atom',
  },
  {
    to: '/settings',
    title: 'Proxy (Valtio-style)',
    description:
      'Mutable proxy objects with automatic snapshot tracking. Mutate directly, read immutable snapshots.',
    badge: '@stateloom/proxy',
  },
];

export function HomePage() {
  return (
    <div>
      <div class="sl-page-header">
        <h1>StateLoom + Solid</h1>
        <p>
          Interactive demos showcasing StateLoom's universal state management with Solid's
          fine-grained reactivity. Each page demonstrates a different paradigm with live examples
          and source code.
        </p>
      </div>

      <div class="sl-home-grid">
        {CARDS.map((card) => (
          <A href={card.to} class="sl-home-card">
            <h3>{card.title}</h3>
            <p>{card.description}</p>
            <span class="sl-badge">{card.badge}</span>
          </A>
        ))}
      </div>
    </div>
  );
}
