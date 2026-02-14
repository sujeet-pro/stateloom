export const CODE_SNIPPETS = {
  counterState: `import { signal, computed } from '@stateloom/core';

/**
 * Counter state using core signals.
 * Demonstrates: signal, computed, toAngularSignal, toObservable.
 */
export const count = signal(0);
export const doubled = computed(() => count.get() * 2);

export function increment(): void {
  count.set(count.get() + 1);
}

export function decrement(): void {
  count.set(count.get() - 1);
}

export function reset(): void {
  count.set(0);
}`,

  counterComponent: `import { Component, type Signal as AngularSignal } from '@angular/core';
import { toAngularSignal, toObservable } from '@stateloom/angular';
import type { Observable } from 'rxjs';
import { count, doubled, increment, decrement, reset } from '../../state/counter.js';

@Component({
  selector: 'app-counter',
  standalone: true,
  template: \\\`
    <section>
      <h2>Counter (toAngularSignal + toObservable)</h2>
      <p>Count (Angular signal): {{ countSig() }}</p>
      <p>Doubled (Angular signal): {{ doubledSig() }}</p>
      <div>
        <button (click)="onDecrement()">-1</button>
        <button (click)="onIncrement()">+1</button>
        <button (click)="onReset()">Reset</button>
      </div>
    </section>
  \\\`,
})
export class CounterComponent {
  readonly countSig: AngularSignal<number> = toAngularSignal(count);
  readonly doubledSig: AngularSignal<number> = toAngularSignal(doubled);
  readonly count$: Observable<number> = toObservable(count);

  onIncrement(): void { increment(); }
  onDecrement(): void { decrement(); }
  onReset(): void { reset(); }
}`,

  todosState: `import { createStore } from '@stateloom/store';
import { logger, devtools } from '@stateloom/devtools';
import { persist, memoryStorage } from '@stateloom/persist';

type Todo = {
  readonly id: number;
  readonly text: string;
  readonly done: boolean;
};

type TodoState = {
  readonly items: readonly Todo[];
  readonly nextId: number;
  readonly add: (text: string) => void;
  readonly toggle: (id: number) => void;
  readonly remove: (id: number) => void;
};

export const todoStore = createStore<TodoState>(
  (set) => ({
    items: [],
    nextId: 1,
    add: (text: string) => {
      set((s) => ({
        items: [...s.items, { id: s.nextId, text, done: false }],
        nextId: s.nextId + 1,
      }));
    },
    toggle: (id: number) => {
      set((s) => ({
        items: s.items.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
      }));
    },
    remove: (id: number) => {
      set((s) => ({
        items: s.items.filter((t) => t.id !== id),
      }));
    },
  }),
  {
    middleware: [
      logger<TodoState>({ name: 'TodoStore', diff: true }),
      devtools<TodoState>({ name: 'TodoStore' }),
      persist<TodoState>({
        key: 'stateloom-angular-todos',
        storage: memoryStorage(),
        partialize: (s) => ({ items: s.items, nextId: s.nextId }),
      }),
    ],
  },
);`,

  todosComponent: `import { Component, type Signal as AngularSignal } from '@angular/core';
import { injectStore } from '@stateloom/angular';
import { todoStore } from '../../state/todos.js';

type Todo = {
  readonly id: number;
  readonly text: string;
  readonly done: boolean;
};

@Component({
  selector: 'app-todo-list',
  standalone: true,
  template: \\\`
    <section>
      <h2>Todos (injectStore + Persist + Devtools)</h2>
      <div>
        <input #todoInput placeholder="Add a todo..." />
        <button (click)="addTodo(todoInput.value); todoInput.value = ''">Add</button>
      </div>
      <ul>
        @for (todo of items(); track todo.id) {
          <li [class.done]="todo.done">
            <span (click)="toggle(todo.id)">
              {{ todo.done ? '\u2713' : '\u25CB' }} {{ todo.text }}
            </span>
            <button (click)="remove(todo.id)">\u00D7</button>
          </li>
        }
      </ul>
      <p>Total: {{ itemCount() }}</p>
    </section>
  \\\`,
})
export class TodoListComponent {
  readonly items: AngularSignal<readonly Todo[]> = injectStore(todoStore, (s) => s.items);
  readonly itemCount: AngularSignal<number> = injectStore(todoStore, (s) => s.items.length);

  addTodo(text: string): void {
    if (text.trim()) { todoStore.getState().add(text.trim()); }
  }
  toggle(id: number): void { todoStore.getState().toggle(id); }
  remove(id: number): void { todoStore.getState().remove(id); }
}`,

  userState: `import { atom, derived } from '@stateloom/atom';

/**
 * User profile using the atom paradigm.
 * Demonstrates: atom, derived, fromObservable (consuming atoms as RxJS streams).
 */
export const nameAtom = atom('Alice');
export const ageAtom = atom(30);
export const emailAtom = atom('alice@example.com');

export const summaryAtom = derived(
  (get) => \\\`\\\${get(nameAtom)}, age \\\${String(get(ageAtom))} <\\\${get(emailAtom)}>\\\`,
);`,

  userComponent: `import { Component, type Signal as AngularSignal } from '@angular/core';
import { toAngularSignal, fromObservable } from '@stateloom/angular';
import { interval, map, startWith } from 'rxjs';
import { nameAtom, ageAtom, emailAtom, summaryAtom } from '../../state/user.js';

@Component({
  selector: 'app-user-profile',
  standalone: true,
  template: \\\`
    <section>
      <h2>User Profile (Atoms + RxJS Interop)</h2>
      <div>
        <label>Name: <input [value]="name()" (input)="onNameChange($event)" /></label>
      </div>
      <div>
        <label>Age: <input type="number" [value]="age()" (input)="onAgeChange($event)" /></label>
      </div>
      <div>
        <label>Email: <input [value]="email()" (input)="onEmailChange($event)" /></label>
      </div>
      <p><strong>Summary:</strong> {{ summary() }}</p>
      <p><strong>Uptime (fromObservable):</strong> {{ uptime() }}s</p>
    </section>
  \\\`,
})
export class UserProfileComponent {
  readonly name: AngularSignal<string> = toAngularSignal(nameAtom);
  readonly age: AngularSignal<number> = toAngularSignal(ageAtom);
  readonly email: AngularSignal<string> = toAngularSignal(emailAtom);
  readonly summary: AngularSignal<string> = toAngularSignal(summaryAtom);
  readonly uptime: AngularSignal<number> = toAngularSignal(
    fromObservable(interval(1000).pipe(startWith(0), map((n) => n + 1)), 0),
  );

  onNameChange(event: Event): void { nameAtom.set((event.target as HTMLInputElement).value); }
  onAgeChange(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isNaN(value)) { ageAtom.set(value); }
  }
  onEmailChange(event: Event): void { emailAtom.set((event.target as HTMLInputElement).value); }
}`,

  settingsState: `import { observable, snapshot } from '@stateloom/proxy';

/** Application settings using the proxy paradigm. */
export const settings = observable({
  theme: 'light' as 'light' | 'dark',
  fontSize: 16,
  notifications: true,
  locale: 'en' as 'en' | 'es' | 'fr' | 'de',
});

export function getSettingsSnapshot(): {
  readonly theme: 'light' | 'dark';
  readonly fontSize: number;
  readonly notifications: boolean;
  readonly locale: 'en' | 'es' | 'fr' | 'de';
} {
  return snapshot(settings);
}`,

  settingsComponent: `import { Component, type WritableSignal, signal as angularSignal, inject, DestroyRef } from '@angular/core';
import { subscribe } from '@stateloom/proxy';
import { settings, getSettingsSnapshot } from '../../state/settings.js';

@Component({
  selector: 'app-proxy-settings',
  standalone: true,
  template: \\\`
    <section>
      <h2>Settings (Proxy Paradigm)</h2>
      <p><em>Direct mutation via proxy — no .set() calls needed.</em></p>
      <div>
        <label>Theme:
          <select [value]="snap().theme" (change)="onThemeChange($event)">
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </div>
      <div>
        <label>Font Size:
          <input type="range" min="12" max="24" [value]="snap().fontSize" (input)="onFontSizeChange($event)" />
          {{ snap().fontSize }}px
        </label>
      </div>
      <div>
        <label>
          <input type="checkbox" [checked]="snap().notifications" (change)="onNotificationsChange($event)" />
          Notifications
        </label>
      </div>
      <div>
        <label>Locale:
          <select [value]="snap().locale" (change)="onLocaleChange($event)">
            <option value="en">English</option>
            <option value="es">Spanish</option>
            <option value="fr">French</option>
            <option value="de">German</option>
          </select>
        </label>
      </div>
      <p><strong>Current snapshot:</strong></p>
      <pre>{{ snapshotJson() }}</pre>
    </section>
  \\\`,
})
export class ProxySettingsComponent {
  private readonly destroyRef = inject(DestroyRef);
  readonly snap: WritableSignal<ReturnType<typeof getSettingsSnapshot>> = angularSignal(getSettingsSnapshot());
  readonly snapshotJson: WritableSignal<string> = angularSignal(JSON.stringify(getSettingsSnapshot(), null, 2));

  constructor() {
    const unsub = subscribe(settings, () => {
      const next = getSettingsSnapshot();
      this.snap.set(next);
      this.snapshotJson.set(JSON.stringify(next, null, 2));
    });
    this.destroyRef.onDestroy(unsub);
  }

  onThemeChange(event: Event): void { settings.theme = (event.target as HTMLSelectElement).value as 'light' | 'dark'; }
  onFontSizeChange(event: Event): void { settings.fontSize = Number((event.target as HTMLInputElement).value); }
  onNotificationsChange(event: Event): void { settings.notifications = (event.target as HTMLInputElement).checked; }
  onLocaleChange(event: Event): void { settings.locale = (event.target as HTMLSelectElement).value as 'en' | 'es' | 'fr' | 'de'; }
}`,

  scopeComponent: `import { Component, type WritableSignal, signal as angularSignal } from '@angular/core';
import { createScope, signal, serializeScope } from '@stateloom/core';
import { injectScope } from '@stateloom/angular';

const sharedCount = signal(0);

@Component({
  selector: 'app-scope-demo',
  standalone: true,
  template: \\\`
    <section>
      <h2>Scope Isolation Demo</h2>
      <p><em>Scopes prevent state leakage between concurrent SSR requests.</em></p>
      <div>
        <h3>Global Signal</h3>
        <p>Value: {{ globalValue() }}</p>
        <button (click)="incrementGlobal()">Increment Global</button>
      </div>
      <div>
        <h3>Injected Scope (from provideStateloomScope)</h3>
        <p>Scope available: {{ hasScope() ? 'Yes' : 'No' }}</p>
      </div>
      <div>
        <h3>Isolated Scope A</h3>
        <p>Value: {{ scopeAValue() }}</p>
        <button (click)="incrementScopeA()">Increment Scope A</button>
        <p>Serialized: <code>{{ scopeASerialized() }}</code></p>
      </div>
      <div>
        <h3>Isolated Scope B (forked from A)</h3>
        <p>Value: {{ scopeBValue() }}</p>
        <button (click)="incrementScopeB()">Increment Scope B</button>
        <p>Serialized: <code>{{ scopeBSerialized() }}</code></p>
      </div>
    </section>
  \\\`,
})
export class ScopeDemoComponent {
  private readonly injectedScope = injectScope();
  private readonly scopeA = createScope();
  private readonly scopeB = this.scopeA.fork();
  // ...scope management and increment methods
}`,

  tabSyncState: `import { createStore } from '@stateloom/store';
import { broadcast } from '@stateloom/tab-sync';

type SharedState = {
  readonly theme: 'light' | 'dark';
  readonly count: number;
  readonly setTheme: (theme: 'light' | 'dark') => void;
  readonly increment: () => void;
  readonly decrement: () => void;
};

export const sharedStore = createStore<SharedState>(
  (set) => ({
    theme: 'light',
    count: 0,
    setTheme: (theme: 'light' | 'dark') => {
      set({ theme });
    },
    increment: () => {
      set((s) => ({ count: s.count + 1 }));
    },
    decrement: () => {
      set((s) => ({ count: s.count - 1 }));
    },
  }),
  {
    middleware: [
      broadcast<SharedState>({
        channel: 'stateloom-angular-tab-sync',
        filter: (state) => ({ theme: state.theme, count: state.count }),
        conflictResolution: 'last-write-wins',
      }),
    ],
  },
);`,

  tabSyncComponent: `import { Component, type Signal as AngularSignal } from '@angular/core';
import { injectStore } from '@stateloom/angular';
import { sharedStore } from '../../state/tab-sync.js';

@Component({
  selector: 'app-tab-sync',
  standalone: true,
  template: \\\`
    <section>
      <h2>Cross-Tab Sync (BroadcastChannel)</h2>
      <p><em>Open this page in two or more tabs. Changes sync instantly.</em></p>
      <div>
        <h3>Shared Counter</h3>
        <p>Count: <strong>{{ count() }}</strong></p>
        <button (click)="onDecrement()">-1</button>
        <button (click)="onIncrement()">+1</button>
      </div>
      <div>
        <h3>Shared Theme</h3>
        <p>Current: <strong>{{ theme() }}</strong></p>
        <button (click)="setTheme('light')">Light</button>
        <button (click)="setTheme('dark')">Dark</button>
      </div>
    </section>
  \\\`,
})
export class TabSyncComponent {
  readonly count: AngularSignal<number> = injectStore(sharedStore, (s) => s.count);
  readonly theme: AngularSignal<'light' | 'dark'> = injectStore(sharedStore, (s) => s.theme);

  onIncrement(): void { sharedStore.getState().increment(); }
  onDecrement(): void { sharedStore.getState().decrement(); }
  setTheme(theme: 'light' | 'dark'): void { sharedStore.getState().setTheme(theme); }
}`,
} as const;
