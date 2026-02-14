type RouteHandler = () => { render: (el: HTMLElement) => void; cleanup?: () => void };

const routes = new Map<string, RouteHandler>();
let currentCleanup: (() => void) | undefined;

export function route(path: string, handler: RouteHandler): void {
  routes.set(path, handler);
}

function getHash(): string {
  return window.location.hash.slice(1) || '/';
}

export function navigate(path: string): void {
  window.location.hash = path;
}

export function startRouter(contentEl: HTMLElement, sidebarEl: HTMLElement): void {
  function update() {
    const hash = getHash();
    const handler = routes.get(hash) ?? routes.get('/');
    if (!handler) return;

    if (currentCleanup) {
      currentCleanup();
      currentCleanup = undefined;
    }

    contentEl.innerHTML = '';
    const page = handler();
    page.render(contentEl);
    currentCleanup = page.cleanup;

    // Update active sidebar links
    sidebarEl.querySelectorAll('.sl-sidebar-link').forEach((link) => {
      const href = link.getAttribute('href');
      if (!href) return;
      const linkPath = href.slice(1); // remove #
      const isActive = linkPath === '/' ? hash === '/' : hash.startsWith(linkPath);
      link.classList.toggle('active', isActive);
    });
  }

  window.addEventListener('hashchange', update);
  update();
}
