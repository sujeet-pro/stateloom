const EXAMPLES = [
  {
    title: 'Signals & Computed',
    to: '/counter',
    packages: ['@stateloom/core'],
    description: 'Reactive primitives with signal(), computed(), and batch().',
  },
  {
    title: 'Store',
    to: '/todos',
    packages: ['@stateloom/store'],
    description: 'Zustand-like single-object store with middleware.',
  },
  {
    title: 'Atom',
    to: '/profile',
    packages: ['@stateloom/atom'],
    description: 'Jotai-like bottom-up atoms with derived computations.',
  },
  {
    title: 'Proxy',
    to: '/settings',
    packages: ['@stateloom/proxy'],
    description: 'Valtio-like mutable proxy with automatic tracking.',
  },
];

export function homePage() {
  return {
    render(el: HTMLElement) {
      el.innerHTML = `
        <div class="sl-page-header">
          <h1>StateLoom + Vanilla JS Examples</h1>
          <p>All four paradigms demonstrated without any framework.</p>
        </div>
        <div class="sl-home-grid">
          ${EXAMPLES.map(
            (ex) => `
            <a href="#${ex.to}" class="sl-home-card">
              <h3>${ex.title}</h3>
              <p>${ex.description}</p>
              <div class="sl-badges">
                ${ex.packages.map((p) => `<span class="sl-badge">${p}</span>`).join('')}
              </div>
            </a>
          `,
          ).join('')}
        </div>
      `;
    },
  };
}
