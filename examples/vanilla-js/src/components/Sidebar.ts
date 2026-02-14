const NAV_GROUPS = [
  { label: 'Getting Started', items: [{ to: '/', label: 'Home' }] },
  { label: 'Core Primitives', items: [{ to: '/counter', label: 'Signals & Computed' }] },
  {
    label: 'Paradigm Adapters',
    items: [
      { to: '/todos', label: 'Store' },
      { to: '/profile', label: 'Atom' },
      { to: '/settings', label: 'Proxy' },
    ],
  },
];

export function renderSidebar(el: HTMLElement): void {
  el.innerHTML = NAV_GROUPS.map(
    (group) => `
    <div class="sl-sidebar-group">
      <div class="sl-sidebar-group-title">${group.label}</div>
      <ul class="sl-sidebar-items">
        ${group.items
          .map(
            (item) => `
          <li><a href="#${item.to}" class="sl-sidebar-link">${item.label}</a></li>
        `,
          )
          .join('')}
      </ul>
    </div>
  `,
  ).join('');
}
