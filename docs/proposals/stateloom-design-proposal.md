# StateLoom — Universal State Management SDK: Design Proposal

**A new isomorphic, framework-agnostic state management library can unify the best patterns from 15+ existing solutions by building a signal-based reactive core with store, atom, and proxy paradigm adapters, composable typed middleware, and first-class SSR support.** This proposal synthesizes deep architectural analysis of Zustand, Jotai, Valtio, Redux Toolkit, MobX, Preact Signals, Solid.js, Nanostores, Pinia, XState, Recoil, Legend State, TanStack Store, Effector, and Angular Signals. The resulting SDK targets every JavaScript runtime—browser, Node.js, Bun, Deno, and Web Workers—with framework adapters for React, Vue, Solid, Svelte, and Angular. What follows is a complete blueprint covering architecture, API surface, middleware design, SSR strategy, ecosystem integration, and package structure.

---

## 1. Feature Set and Capability Matrix

The landscape reveals four distinct reactivity paradigms, each with clear strengths. The proposed SDK must support all four while sharing a single reactive core.

| Capability         | Zustand        | Jotai           | Valtio           | RTK                | MobX          | Signals (Preact) | Legend State   | Nanostores             | Effector      | **Proposed SDK**           |
| ------------------ | -------------- | --------------- | ---------------- | ------------------ | ------------- | ---------------- | -------------- | ---------------------- | ------------- | -------------------------- |
| Bundle (gz)        | ~1.1 KB        | ~3.3 KB         | ~3.5 KB          | ~13.5 KB           | ~5.5 KB       | ~1 KB            | ~4 KB          | ~0.3 KB                | ~8 KB         | **Target: ~1.5 KB core**   |
| Store-based        | ✅             | —               | —                | ✅                 | —             | —                | —              | ✅                     | ✅            | ✅                         |
| Atom-based         | —              | ✅              | —                | —                  | —             | —                | —              | ✅                     | —             | ✅                         |
| Proxy-based        | —              | —               | ✅               | —                  | ✅            | —                | ✅             | —                      | —             | ✅                         |
| Signal-based       | —              | —               | —                | —                  | —             | ✅               | ✅             | —                      | —             | ✅ (core)                  |
| Framework-agnostic | Vanilla export | Store API       | Vanilla core     | Redux core         | Core          | signals-core     | Core           | ✅ Native              | Core          | ✅ Native                  |
| Typed middleware   | Partial        | —               | —                | ✅                 | Interceptors  | —                | —              | —                      | sample/attach | ✅                         |
| SSR/hydration      | Manual Context | useHydrateAtoms | Manual           | next-redux-wrapper | Manual        | Basic            | Basic          | Limited                | Fork API ✅   | ✅ Fork-inspired           |
| Persistence        | Built-in       | atomWithStorage | Manual           | redux-persist      | Manual        | —                | ✅ First-class | @nanostores/persistent | Community     | ✅ Built-in                |
| DevTools           | Redux DevTools | Jotai DevTools  | Redux DevTools   | ✅ Native          | MobX DevTools | —                | —              | Logger                 | Inspector     | ✅ Redux DevTools + custom |
| Cross-tab sync     | —              | —               | —                | —                  | —             | —                | —              | Built-in (@persistent) | —             | ✅ BroadcastChannel        |
| Undo/redo          | —              | —               | proxyWithHistory | redux-undo         | Manual        | —                | —              | —                      | —             | ✅ Built-in                |
| TypeScript         | Good           | Excellent       | Good             | Excellent          | Good          | Good             | Good           | Excellent              | Excellent     | **Excellent**              |

**Design principles derived from research:**

- **Nanostores-level footprint** for the core (~1–2 KB gzipped), with additive bundle cost for features
- **Preact Signals-inspired reactive core** using push-pull hybrid propagation with lazy computed evaluation and doubly-linked-list dependency tracking
- **Effector-inspired SSR** with fork/scope isolation for per-request stores
- **Legend State-inspired persistence** with declarative, plugin-based sync
- **Zustand-inspired middleware** composition with full TypeScript generic inference
- **TanStack/Nanostores-inspired adapter pattern** with minimal `subscribe`/`get` contract

---

## 2. Public API and DX Design Across Multiple Paradigms

The SDK exposes a unified reactive core with four paradigm-specific entry points, each offering familiar DX patterns from the library developers already know.

### 2.1 Core Primitives (framework-agnostic, `@stateloom/core`)

```typescript
import { signal, computed, effect, batch } from '@stateloom/core';

// Signal: reactive value container (push-pull hybrid)
const count = signal(0); // Signal<number>
count.get(); // 0
count.set(5); // push notification
count.update((n) => n + 1); // functional update

// Computed: lazy, memoized derived signal
const doubled = computed(() => count.get() * 2); // ReadonlySignal<number>
doubled.get(); // 12 (only computes when read + dirty)

// Effect: side-effect that auto-tracks dependencies
const dispose = effect(() => {
  console.log('Count is:', count.get()); // auto-subscribes to count
});
// Returns cleanup/dispose function

// Batch: coalesce multiple writes into single notification
batch(() => {
  count.set(10);
  otherSignal.set('hello');
}); // Effects fire once after batch completes
```

The core uses the **push-pull hybrid algorithm** proven by Preact Signals and Angular Signals. When a signal's value changes, it eagerly pushes "dirty" marks through the dependency graph but does not recompute anything. Computed signals only recompute when their `.get()` is called (pull phase). This solves the diamond problem without glitches: node D depending on B and C (both depending on A) never sees an intermediate state.

### 2.2 Store Paradigm (`@stateloom/store`)

Familiar to Zustand and Redux Toolkit users. A single object holds related state and actions:

```typescript
import { createStore } from '@stateloom/store';

const counterStore = createStore((set, get) => ({
  count: 0,
  doubled: computed(() => get().count * 2), // embedded computed
  increment: () => set((state) => ({ count: state.count + 1 })),
  reset: () => set({ count: 0 }),
}));

// Vanilla usage
counterStore.getState().count; // 0
counterStore.getState().increment();
counterStore.subscribe((state) => console.log(state.count));

// React (via @stateloom/react)
const count = useStore(counterStore, (s) => s.count);
```

Internally, `createStore` creates a signal holding the state object. The `set` function merges partial state (like Zustand's shallow merge) and triggers the signal's notification. Selectors in framework adapters use `computed` under the hood for automatic memoization.

### 2.3 Atom Paradigm (`@stateloom/atom`)

Familiar to Jotai users. Bottom-up composition with automatic dependency tracking:

```typescript
import { atom, computed as derivedAtom } from '@stateloom/atom';

const countAtom = atom(0); // Atom<number>
const userAtom = atom<User | null>(null); // explicit generic
const doubledAtom = derivedAtom((get) => get(countAtom) * 2); // derived

// Write-only derived atom
const incrementAtom = atom(null, (get, set) => set(countAtom, get(countAtom) + 1));

// Async atom (triggers Suspense in React)
const fetchUserAtom = atom(async (get) => {
  const id = get(userIdAtom);
  return fetch(`/api/users/${id}`).then((r) => r.json());
});

// React usage
const [count, setCount] = useAtom(countAtom);
const value = useAtomValue(doubledAtom); // read-only, fewer re-renders
const doIncrement = useSetAtom(incrementAtom);
```

Atoms are config objects (not value containers)—values reside in a `Scope` (analogous to Jotai's Store). This enables SSR isolation via `createScope()`, where each server request gets its own scope. The dependency graph uses `WeakMap<AtomConfig, AtomState>` for automatic garbage collection when atom configs lose all references.

### 2.4 Proxy Paradigm (`@stateloom/proxy`)

Familiar to Valtio and MobX users. Mutable syntax with transparent tracking:

```typescript
import { observable, snapshot, observe } from '@stateloom/proxy';

const state = observable({
  user: { name: 'Alice', age: 30 },
  todos: [{ text: 'Learn', done: false }],
});

// Direct mutation — automatically tracked
state.user.name = 'Bob';
state.todos.push({ text: 'Build', done: false });

// Immutable snapshot with structural sharing (for React)
const snap = snapshot(state);  // deeply frozen, structurally shared

// Auto-tracking effect (like MobX autorun)
const dispose = observe(() => {
  console.log(`${state.user.name} has ${state.todos.length} todos`);
});

// React usage
const snap = useSnapshot(state);  // only re-renders on accessed properties
return <div>{snap.user.name}</div>;
```

Proxy implementation uses a **two-layer architecture** inspired by Valtio: write-tracking proxy on the source (intercepts `set` traps for mutation detection) and read-tracking proxy on snapshots (from `proxy-compare`) for automatic render optimization. Nested objects are recursively proxied. `ref()` opts out specific values from proxying (for DOM elements, class instances).

### 2.5 TypeScript Design

All APIs use inference-first design. Key patterns borrowed from the ecosystem:

```typescript
// Store: curried generic for invariant types (Zustand pattern)
const store = createStore<MyState>()((set, get) => ({ ... }));

// Atom: inferred from initial value, explicit for complex types
const numAtom = atom(0);              // Atom<number> — inferred
const userAtom = atom<User | null>(null);  // explicit

// Middleware: higher-kinded mutator tracking (Zustand-inspired)
type StateCreator<T, Mis extends Mutators = [], Mos extends Mutators = []> =
  (set: SetFn<T>, get: GetFn<T>, api: StoreApi<T>) => T;

// Selector: return type inference
const count = useStore(store, state => state.count); // number — inferred

// Plugin: typed context
interface PluginContext<T> {
  store: StoreApi<T>;
  subscribe: (cb: (state: T) => void) => () => void;
  getInitialState: () => T;
}
```

---

## 3. Internal Data Flow and Reactive Core Architecture

### The Reactive Kernel

At the heart of the SDK sits a **signal graph engine** inspired by `@preact/signals-core` with optimizations from Solid.js and Angular Signals:

```
┌──────────────────────────────────────────────────┐
│                 Reactive Core (~1.5KB)            │
│                                                    │
│  signal(value)  ──→  Signal<T>                    │
│  computed(fn)   ──→  ReadonlySignal<T>            │
│  effect(fn)     ──→  EffectHandle                 │
│  batch(fn)      ──→  void                         │
│  scope()        ──→  Scope (SSR isolation)         │
│                                                    │
│  ┌─────────────────────────────────────────────┐  │
│  │  Dependency Graph (doubly-linked lists)      │  │
│  │  Push: dirty marks propagate eagerly         │  │
│  │  Pull: recomputation only on .get()          │  │
│  │  Batching: outermost batch defers effects    │  │
│  │  Equality: Object.is by default, custom eq   │  │
│  └─────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────┘
         │              │              │
    ┌────┴────┐    ┌───┴────┐    ┌───┴────┐
    │  Store  │    │  Atom  │    │ Proxy  │
    │ Paradigm│    │Paradigm│    │Paradigm│
    └────┬────┘    └───┬────┘    └───┬────┘
         │              │              │
    ┌────┴──────────────┴──────────────┴────┐
    │        Framework Adapters              │
    │  @stateloom/react  @stateloom/vue       │
    │  @stateloom/solid  @stateloom/svelte    │
    │  @stateloom/angular                     │
    └───────────────────────────────────────┘
```

**Dependency tracking internals** use Preact Signals v1.2+'s optimized approach: each dependency relationship is represented by a **Node** shared between source and consumer, forming two interleaved doubly-linked lists. This achieves **O(1) add/remove** without `Set` allocation overhead. When `computed` or `effect` re-evaluates, it walks its existing node list and reuses/removes nodes, avoiding garbage creation.

**Notification flow:**

1. `signal.set(newValue)` → equality check (`Object.is` by default) → if different, increment version counter
2. Push phase: walk all downstream nodes, mark each computed as DIRTY, mark each effect as PENDING
3. If inside `batch()`: defer step 4 until batch completes
4. Pull phase: scheduled effects call `.get()` on their dependencies → dirty computeds recompute → effects execute with fresh values

**The Store paradigm** wraps a single signal containing the state object. `set(partial)` creates a new object via `Object.assign({}, state, partial)` and calls `signal.set(newObj)`. Selectors are `computed(() => selector(stateSignal.get()))`.

**The Atom paradigm** maintains a `Scope` (a `WeakMap<AtomConfig, Signal>`) that lazily creates signals for atoms on first access. Derived atoms become `computed` signals whose read functions call `scope.get(depAtom)`.

**The Proxy paradigm** creates an ES Proxy that intercepts `set` traps. Each mutation increments a version signal. `snapshot()` performs a lazy copy-on-write traversal with structural sharing (unchanged subtrees retain references). The read-tracking layer uses `proxy-compare` for automatic render optimization.

---

## 4. Middleware and Plugin Architecture

### Composable, Typed Middleware

The middleware system unifies the best patterns from Redux (chainable interceptors), Zustand (state-creator wrapping), MobX (interceptors), and Pinia (lifecycle hooks):

```typescript
// Middleware type — wraps setState with before/after hooks
interface Middleware<T> {
  name: string;
  init?: (api: MiddlewareAPI<T>) => void;
  onSet?: (api: MiddlewareAPI<T>, next: SetFn<T>, partial: Partial<T>) => void;
  onGet?: (api: MiddlewareAPI<T>, key: keyof T) => void;
  onSubscribe?: (api: MiddlewareAPI<T>, listener: Listener<T>) => Listener<T>;
  onDestroy?: (api: MiddlewareAPI<T>) => void;
}

interface MiddlewareAPI<T> {
  getState: () => T;
  setState: (partial: Partial<T>) => void;
  subscribe: (listener: (state: T) => void) => () => void;
  getInitialState: () => T;
}
```

**Middleware composition** uses a pipeline pattern. Each middleware's `onSet` wraps the next, forming a chain:

```typescript
// Usage: applying middleware to a store
const store = createStore((set, get) => ({ count: 0 }), {
  middleware: [logger(), devtools({ name: 'Counter' }), persist({ key: 'counter' })],
});

// Middleware execution order: logger.onSet → devtools.onSet → persist.onSet → actual setState
```

**Built-in middleware:**

- **`devtools(options)`** — Connects to Redux DevTools Extension using the standard protocol (`window.__REDUX_DEVTOOLS_EXTENSION__.connect()`). Sends `init`, `send(action, state)` messages. Supports time-travel by listening for `JUMP_TO_STATE` dispatches. Action names are inferred from function names or explicit labels.
- **`persist(options)`** — Configurable storage persistence with `partialize`, `merge`, `version`, `migrate` (borrowed from Zustand's excellent persist middleware design). Storage abstraction: `{ getItem, setItem, removeItem }` supports sync and async backends.
- **`immer()`** — Enables mutable update syntax within `set()` via Immer integration.
- **`logger()`** — Logs state transitions with diff highlighting.
- **`broadcast()`** — Cross-tab sync via BroadcastChannel.
- **`history(options)`** — Undo/redo stack with configurable depth and structural sharing.

### Plugin System for Lifecycle Hooks

Beyond middleware (which intercepts state operations), a plugin system provides broader lifecycle hooks, inspired by Pinia:

```typescript
interface Plugin<T> {
  name: string;
  setup(context: PluginContext<T>): void | PluginTeardown;
}

interface PluginContext<T> {
  store: StoreApi<T>;
  onAction: (hook: ActionHook) => void; // before/after action execution
  onStateChange: (hook: StateHook<T>) => void; // after state changes
  onMount: (hook: () => void) => void; // first subscriber
  onUnmount: (hook: () => void) => void; // last subscriber leaves
}
```

---

## 5. SSR Hydration Strategy for Next.js

SSR is where most state libraries fail. The research reveals three critical requirements: **per-request store isolation** (preventing cross-request data leakage in serverless), **safe hydration** (preventing mismatches), and **streaming support** (for React Suspense). The SDK adopts Effector's fork-inspired isolation model combined with Zustand's App Router patterns.

### The Scope Model

```typescript
import { createScope, runInScope, serializeScope } from '@stateloom/core';

// Server: create isolated scope per request
const scope = createScope();

// Run store operations within scope (all signal reads/writes are scoped)
await runInScope(scope, async () => {
  counterStore.getState().increment();
  await fetchDataEffect();
});

// Serialize for client transfer
const serialized = serializeScope(scope);
// → { 'counter': { count: 1 }, 'user': { name: 'Alice' } }
```

### Next.js Pages Router Pattern

```tsx
// pages/index.tsx
export const getServerSideProps = async () => {
  const scope = createScope();
  await runInScope(scope, async () => {
    await fetchInitialData();
  });
  return { props: { __STATEKIT_STATE: serializeScope(scope) } };
};

export default function Page({ __STATEKIT_STATE }) {
  return (
    <ScopeProvider initialState={__STATEKIT_STATE}>
      <App />
    </ScopeProvider>
  );
}
```

### Next.js App Router Pattern

```tsx
// app/layout.tsx (RSC — server component)
export default async function Layout({ children }) {
  const initialData = await fetchData(); // native fetch in RSC
  return (
    <ScopeProvider initialState={{ counter: { count: initialData.count } }}>
      {children}
    </ScopeProvider>
  );
}

// app/ScopeProvider.tsx
('use client');
import { createScope, ScopeContext } from '@stateloom/react';

export function ScopeProvider({ children, initialState }) {
  const scopeRef = useRef(null);
  if (!scopeRef.current) {
    scopeRef.current = createScope({ initialState });
  }
  return <ScopeContext.Provider value={scopeRef.current}>{children}</ScopeContext.Provider>;
}
```

**Design rules enforced by the SDK:**

- **No module-level singletons**: `createScope()` factory ensures per-request isolation; the SDK warns in development if a store is accessed outside a scope during SSR
- **RSCs cannot interact with stores**: Stores only operate in client components; RSCs pass data via props to the `ScopeProvider` boundary
- **`useRef` for scope stability**: The scope reference persists across client-side re-renders without re-creation
- **`useSyncExternalStore` with `getServerSnapshot`**: Framework adapters use React 18's built-in hydration-safe external store subscription, providing a `getServerSnapshot` that returns the initial hydrated value to prevent mismatches

### Streaming SSR and Suspense Integration

Async atoms/computeds naturally integrate with React Suspense. When a computed signal returns a `Promise`, the React adapter throws it during render (triggering Suspense). The scope's serialization includes pending promises that resolve during streaming:

```tsx
// Async computed triggers Suspense
const userData = computed(async () => {
  const res = await fetch('/api/user');
  return res.json();
});

// In RSC with streaming
<Suspense fallback={<Loading />}>
  <UserProfile /> {/* suspends until userData resolves */}
</Suspense>;
```

---

## 6. Isomorphic Runtime Support Strategy

The core package uses **zero platform-specific APIs**. All runtime-dependent features (persistence, BroadcastChannel, DevTools) are isolated in separate packages or configured via dependency injection.

### Runtime Detection and Feature Gating

```typescript
// Internal runtime detection (not exported — used by optional packages)
const _env = {
  isBrowser: typeof window !== 'undefined' && typeof document !== 'undefined',
  isNode: typeof process !== 'undefined' && !!process.versions?.node,
  isDeno: typeof Deno !== 'undefined',
  isBun: typeof Bun !== 'undefined',
  isWorker: typeof WorkerGlobalScope !== 'undefined',
  isServiceWorker: typeof ServiceWorkerGlobalScope !== 'undefined',
} as const;
```

**The core (`@stateloom/core`) works everywhere** because it relies only on standard JavaScript: closures, `WeakMap`, `Set`, `Object.is`, `Promise`, `queueMicrotask`. No `window`, `document`, `localStorage`, or Node.js APIs.

### Conditional Package Exports

```json
{
  "exports": {
    ".": {
      "import": { "types": "./dist/index.d.mts", "default": "./dist/index.mjs" },
      "require": { "types": "./dist/index.d.cts", "default": "./dist/index.cjs" }
    },
    "./persist": {
      "import": "./dist/persist.mjs",
      "require": "./dist/persist.cjs"
    }
  },
  "type": "module",
  "sideEffects": false
}
```

**Runtime-specific persistence backends** are injected at configuration time, not hardcoded:

```typescript
import { configurePersistence } from '@stateloom/persist';

// Browser
configurePersistence({ backend: localStorage });

// React Native
import { mmkvStorage } from '@stateloom/persist-mmkv';
configurePersistence({ backend: mmkvStorage });

// Node.js/Edge
import { redisBackend } from '@stateloom/persist-redis';
configurePersistence({ backend: redisBackend(redisClient) });
```

---

## 7. Ecosystem: DevTools, Persistence, Cross-Tab Sync, Undo/Redo

### DevTools Integration (`@stateloom/devtools`)

The SDK connects to the **Redux DevTools Extension** using the standard protocol, which is the de facto standard adopted by Zustand, Valtio, MobX, and Jotai. Additionally, a custom inspector API enables advanced tooling:

```typescript
// Redux DevTools (zero-config)
import { devtools } from '@stateloom/devtools';
const store = createStore(creator, { middleware: [devtools({ name: 'MyStore' })] });

// Custom inspector API (for building custom DevTools)
import { inspect } from '@stateloom/devtools';
inspect((event) => {
  // event: { type: 'state-change' | 'action' | 'effect', ... }
  // Broadcasts to any connected inspector (Chrome extension, Stately-like visualizer)
});
```

Time-travel debugging works by maintaining a lifted action log. On `JUMP_TO_STATE`, the middleware replays actions from the initial state up to the target index, skipping toggled-off actions.

### Persistence Adapters (`@stateloom/persist`)

The persistence system draws from Legend State's declarative sync model and Zustand's `persist` middleware API:

```typescript
import { persist, indexedDBStorage, cookieStorage } from '@stateloom/persist';

const store = createStore(creator, {
  middleware: [
    persist({
      key: 'user-preferences',
      storage: indexedDBStorage({ dbName: 'app', storeName: 'state' }),
      partialize: (state) => ({ theme: state.theme, locale: state.locale }),
      version: 2,
      migrate: (persisted, version) => {
        if (version < 2) return { ...persisted, locale: 'en' };
        return persisted;
      },
    }),
  ],
});
```

**Built-in storage adapters:**

- `localStorageBackend` — synchronous, web-only, ~4–10 MB limit
- `sessionStorageBackend` — same-tab session persistence
- `cookieStorage({ maxAge, path, sameSite })` — SSR-compatible, ~4 KB limit, ideal for auth tokens
- `indexedDBStorage({ dbName, version })` — async, large capacity, web-only
- `memoryStorage()` — in-memory (useful for testing and SSR)

**Custom storage contract** (matches Zustand's proven interface):

```typescript
interface StorageAdapter {
  getItem(key: string): string | null | Promise<string | null>;
  setItem(key: string, value: string): void | Promise<void>;
  removeItem(key: string): void | Promise<void>;
}
```

### Cross-Tab Sync via BroadcastChannel (`@stateloom/tab-sync`)

```typescript
import { broadcast } from '@stateloom/tab-sync';

const store = createStore(creator, {
  middleware: [
    broadcast({
      channel: 'app-state',
      filter: (state) => ({ theme: state.theme }), // only sync specific fields
      conflictResolution: 'last-write-wins', // or 'timestamp' or custom fn
    }),
  ],
});
```

The middleware creates a `BroadcastChannel` instance, posts serialized state diffs on change, and applies incoming changes. A **loop-prevention flag** ensures incoming broadcasts don't re-broadcast. Graceful degradation: if `BroadcastChannel` is unavailable (Node.js, older browsers), the middleware is a no-op.

### Undo/Redo (`@stateloom/history`)

Two implementation strategies are provided:

```typescript
import { history } from '@stateloom/history';

// Strategy 1: Snapshot stack (simple, memory-heavy for large state)
const store = createStore(creator, {
  middleware: [history({ maxDepth: 50, strategy: 'snapshot' })],
});
store.undo();
store.redo();
store.history.canUndo; // boolean signal
store.history.canRedo; // boolean signal

// Strategy 2: Command pattern (memory-efficient, requires explicit commands)
const store = createStore(creator, {
  middleware: [history({ strategy: 'command' })],
});
store.dispatch(new SetValueCommand('name', 'Alice'));
store.undo(); // calls command.unexecute()
```

Snapshot-based undo uses **Immer's structural sharing** so that unchanged subtrees share references across history entries, dramatically reducing memory for large state trees.

### Telemetry Hooks (`@stateloom/telemetry`)

```typescript
import { telemetry } from '@stateloom/telemetry';

const store = createStore(creator, {
  middleware: [
    telemetry({
      onStateChange: (prev, next, metadata) => {
        analytics.track('state_change', { store: metadata.name, duration: metadata.durationMs });
      },
      onError: (error, context) => errorReporter.capture(error),
    }),
  ],
});
```

---

## 8. Server-Side Patterns: In-Memory Cache and Redis-Backed State

### In-Memory Server State

For long-running Node.js servers, the SDK provides a server-optimized scope with TTL-based eviction:

```typescript
import { createServerScope } from '@stateloom/server';

const scope = createServerScope({
  ttl: 60_000, // evict unused stores after 60s
  maxEntries: 10_000, // LRU eviction
});

// Per-request usage (Express/Fastify)
app.get('/api/data', async (req, res) => {
  const requestScope = scope.fork(); // isolated per request
  await runInScope(requestScope, async () => {
    /* ... */
  });
  res.json(serializeScope(requestScope));
});
```

### Redis-Backed State (`@stateloom/persist-redis`)

For serverless and edge environments where in-memory state is ephemeral:

```typescript
import { createRedisBackend } from '@stateloom/persist-redis';

// HTTP-based Redis (works in Edge Runtime, Cloudflare Workers)
const backend = createRedisBackend({
  url: process.env.UPSTASH_REDIS_URL,
  token: process.env.UPSTASH_REDIS_TOKEN,
  protocol: 'http', // no TCP — Edge-compatible
  ttl: 3600,
});

// Attach to store
const store = createStore(creator, {
  middleware: [persist({ key: 'session:${userId}', storage: backend })],
});
```

### Edge Runtime Compatibility

The SDK targets Edge Runtime (Vercel Edge, Cloudflare Workers) by ensuring the core uses no Node.js APIs. Platform-specific backends handle storage:

- **Cloudflare KV**: `@stateloom/persist-cf-kv` — eventually consistent, global
- **Cloudflare Durable Objects**: `@stateloom/persist-cf-do` — strongly consistent, stateful
- **Vercel KV**: `@stateloom/persist-vercel-kv` — Redis via Upstash HTTP

---

## 9. Package Structure: Monorepo with Core Plus Adapters

### Monorepo Layout

```
stateloom/
├── packages/
│   ├── core/                    # @stateloom/core — reactive kernel (~1.5KB gz)
│   │   └── src/
│   │       ├── signal.ts        # signal, computed, effect, batch
│   │       ├── scope.ts         # SSR isolation (fork, serialize)
│   │       └── index.ts
│   ├── store/                   # @stateloom/store — store paradigm
│   ├── atom/                    # @stateloom/atom — atom paradigm
│   ├── proxy/                   # @stateloom/proxy — proxy paradigm
│   │
│   ├── react/                   # @stateloom/react — React adapter
│   ├── vue/                     # @stateloom/vue — Vue adapter
│   ├── solid/                   # @stateloom/solid — Solid adapter
│   ├── svelte/                  # @stateloom/svelte — Svelte adapter
│   ├── angular/                 # @stateloom/angular — Angular adapter
│   │
│   ├── devtools/                # @stateloom/devtools — Redux DevTools + inspector
│   ├── persist/                 # @stateloom/persist — persistence framework
│   ├── persist-redis/           # @stateloom/persist-redis — Redis backend
│   ├── tab-sync/                # @stateloom/tab-sync — BroadcastChannel cross-tab
│   ├── history/                 # @stateloom/history — undo/redo
│   ├── immer/                   # @stateloom/immer — Immer integration
│   ├── server/                  # @stateloom/server — server-side utilities
│   └── telemetry/               # @stateloom/telemetry — analytics hooks
│
├── examples/
│   ├── react-nextjs-pages/
│   ├── react-nextjs-app/
│   ├── vue-nuxt/
│   ├── solid-start/
│   └── svelte-kit/
│
├── pnpm-workspace.yaml
├── turbo.json
├── .changeset/
└── tsconfig.base.json
```

### Tooling Stack

| Tool                | Purpose                                                                 |
| ------------------- | ----------------------------------------------------------------------- |
| **pnpm workspaces** | Package management, workspace linking                                   |
| **Turborepo**       | Task orchestration, caching, dependency-aware builds                    |
| **tsup**            | Bundling (ESM + CJS, powered by esbuild, generates `.d.ts`)             |
| **Changesets**      | Coordinated versioning, automated CHANGELOG, GitHub Actions PR workflow |
| **Vitest**          | Testing across packages                                                 |

### Package Dependency Graph

```
@stateloom/core  ← peer dep for all packages
    ↑
    ├── @stateloom/store  (depends on core)
    ├── @stateloom/atom   (depends on core)
    ├── @stateloom/proxy  (depends on core + proxy-compare)
    │
    ├── @stateloom/react  (peers: core, react)
    ├── @stateloom/vue    (peers: core, vue)
    ├── @stateloom/solid  (peers: core, solid-js)
    ├── @stateloom/svelte (peers: core, svelte)
    ├── @stateloom/angular(peers: core, @angular/core)
    │
    ├── @stateloom/devtools   (peers: core)
    ├── @stateloom/persist    (peers: core)
    ├── @stateloom/tab-sync   (peers: core, store)
    └── @stateloom/history    (peers: core)
```

Every adapter package lists `@stateloom/core` and its framework as **peerDependencies**. Internal workspace references use `"@stateloom/core": "workspace:^"` which Changesets resolves to the published version during publish. Every `package.json` includes `"sideEffects": false` for optimal tree-shaking.

### Framework Adapter Implementation Pattern

Each adapter is **50–200 lines** bridging the core's `subscribe`/`get` contract to the framework's reactivity system. The universal interface the core exposes:

```typescript
interface Subscribable<T> {
  get(): T;
  subscribe(callback: (value: T) => void): () => void; // returns unsubscribe
}
```

**React adapter** (`@stateloom/react`):

```typescript
import { useSyncExternalStore } from 'react';

export function useSignal<T>(signal: Subscribable<T>): T {
  return useSyncExternalStore(
    signal.subscribe,
    signal.get,
    signal.get, // getServerSnapshot for SSR
  );
}
```

**Vue adapter** (`@stateloom/vue`):

```typescript
import { shallowRef, onScopeDispose } from 'vue';

export function useSignal<T>(signal: Subscribable<T>): Ref<T> {
  const ref = shallowRef(signal.get());
  const unsub = signal.subscribe((val) => {
    ref.value = val;
  });
  onScopeDispose(unsub);
  return ref;
}
```

**Svelte adapter**: Nanostores proved that implementing Svelte's store contract (`subscribe` method returning unsubscribe) enables native `$store` syntax with zero adapter code. The SDK's signals already satisfy this contract.

**Angular adapter** (`@stateloom/angular`):

```typescript
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class StateloomService {
  toObservable<T>(signal: Subscribable<T>): Observable<T> {
    return new Observable((subscriber) => {
      subscriber.next(signal.get());
      return signal.subscribe((val) => subscriber.next(val));
    });
  }
}
```

### Memory Leak Prevention Strategy

The SDK employs a layered defense against memory leaks:

- **Explicit disposal**: Every `subscribe`, `effect`, and `observe` returns an unsubscribe function. Framework adapters auto-call this in `useEffect` cleanup / `onScopeDispose` / `onCleanup`.
- **Lazy activation** (Nanostores pattern): Stores track subscriber count. `onMount` fires on first subscriber, cleanup fires when count drops to zero. Idle stores consume no resources.
- **WeakMap-based atom state**: Atom paradigm stores values in `WeakMap<AtomConfig, State>`. When atom config objects lose all references, their state is automatically garbage collected.
- **WeakRef safety net**: For long-lived subscriptions, optional `WeakRef`-based subscribers degrade gracefully if the consumer is GC'd (used as a safety net, never as primary mechanism since GC timing is non-deterministic).

### Testing Utilities (`@stateloom/testing`)

```typescript
import { createTestScope, mockStore } from '@stateloom/testing';

// Isolated scope per test (auto-reset)
let scope: TestScope;
beforeEach(() => { scope = createTestScope(); });
afterEach(() => { scope.reset(); });

test('increment works', () => {
  const store = scope.get(counterStore);
  store.getState().increment();
  expect(store.getState().count).toBe(1);
});

// Mock stores for component testing
test('renders count', () => {
  const { getByText } = render(
    <TestScopeProvider overrides={{ [counterStore.id]: { count: 42 } }}>
      <Counter />
    </TestScopeProvider>
  );
  expect(getByText('42')).toBeDefined();
});
```

---

## 10. Package Naming and npm Strategy

The SDK is published under the **`@stateloom`** npm organization. The name evokes weaving together threads of state — fitting for a library that interweaves multiple paradigms, frameworks, and runtimes into a unified fabric. It follows the scoped-package pattern established by TanStack (`@tanstack/*`), XState (`@xstate/*`), Nanostores (`@nanostores/*`), and Preact Signals (`@preact/*`).

### Package Naming Convention

- `@stateloom/core` — reactive kernel
- `@stateloom/store`, `@stateloom/atom`, `@stateloom/proxy` — paradigms
- `@stateloom/react`, `@stateloom/vue`, `@stateloom/solid`, `@stateloom/svelte`, `@stateloom/angular` — framework adapters
- `@stateloom/devtools`, `@stateloom/persist`, `@stateloom/tab-sync`, `@stateloom/history`, `@stateloom/telemetry` — ecosystem
- `@stateloom/server`, `@stateloom/persist-redis`, `@stateloom/immer`, `@stateloom/testing` — extended utilities

---

## Conclusion

This design proposal synthesizes the most successful patterns from **15 state management libraries** into a cohesive architecture. Three insights drive the design forward beyond what exists today.

**First, the signal graph is the universal primitive.** Every paradigm—stores, atoms, proxies—can be expressed as compositions of signals and computed values. Building on a signal core (aligned with the TC39 Signals proposal, currently Stage 1) means the SDK is architecturally future-proof. When native signals ship in JavaScript engines, the core can delegate to them with zero API changes.

**Second, SSR isolation must be a first-class primitive, not an afterthought.** Effector's Fork API demonstrated that per-request scope isolation eliminates the entire class of "store singleton in serverless" bugs that plague Zustand, Redux, Nanostores, and MobX in production. The proposed `Scope` model makes this the default behavior, with `serializeScope` and `runInScope` as core APIs rather than community workarounds.

**Third, the framework adapter surface is remarkably small.** The research confirms that a `Subscribable<T>` interface with `get()` and `subscribe()` is sufficient for every major framework. React needs `useSyncExternalStore`, Vue needs a `shallowRef` wrapper, Svelte needs nothing (native store contract compatibility), Solid needs `createSignal`, and Angular needs an RxJS `Observable` wrapper. Each adapter is under 200 lines. The real engineering investment belongs in the core, not the adapters—a lesson proven by Nanostores, TanStack, and Preact Signals.

The target **~1.5 KB gzipped core** with additive costs for paradigm modules and ecosystem packages positions the SDK competitively against Zustand (~1.1 KB) and Nanostores (~0.3 KB) while offering dramatically more functionality. The composable middleware system, first-class persistence, and SSR isolation fill gaps that no single existing library addresses completely.
