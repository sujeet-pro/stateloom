# State Management Research

This document synthesizes research on the JavaScript state management ecosystem, covering reactivity patterns, paradigm best practices, framework integration strategies, middleware architecture, performance techniques, developer experience, and competitive positioning. It serves as the foundational research backing StateLoom's architectural decisions.

---

## 1. Signal-Based Reactivity Patterns

### 1.1 TC39 Signals Proposal

The [TC39 Signals proposal](https://github.com/tc39/proposal-signals) aims to bring native signal primitives to JavaScript. The proposal reached Stage 1 on the April 2024 TC39 agenda and remains in early-stage development as of 2026. The collaborators are taking a deliberately conservative approach, developing multiple production-grade polyfill implementations before pursuing further stage advancement.

**Timeline expectations**: Native signals across all browsers are expected to take at least 2-3 years from Stage 1, meaning polyfills remain necessary through 2027 at minimum.

**Proposed API surface** (simplified):

```typescript
// TC39 Signals proposal (Stage 1)
const counter = new Signal.State(0);
const doubled = new Signal.Computed(() => counter.get() * 2);

counter.set(5);
doubled.get(); // 10
```

**Key design decisions in the proposal**:

- **Pull-based computed evaluation**: Computed signals only recompute when read, not when dependencies change
- **No built-in effect primitive**: Effects are left to userland/frameworks — the proposal focuses on the reactive graph only
- **Equality semantics**: Custom equality functions determine whether a change propagates
- **Watcher API**: A low-level `Signal.subtle.Watcher` enables frameworks to schedule their own effect systems

**Implications for StateLoom**: By aligning the core API with the TC39 proposal (`signal()`, `computed()`, `effect()`), StateLoom positions itself for a zero-API-change migration when native signals ship. The `effect()` primitive — which the TC39 proposal deliberately omits — becomes StateLoom's userland addition, consistent with how frameworks layer effects on top of the proposed signal graph.

### 1.2 Push-Pull Hybrid Model

The push-pull hybrid algorithm, proven by Preact Signals and Angular Signals, is the dominant reactivity model in modern state management:

```mermaid
sequenceDiagram
    participant S as Signal
    participant C as Computed
    participant E as Effect

    Note over S,E: Push Phase (eager)
    S->>S: set(newValue)
    S->>C: mark DIRTY
    S->>E: mark PENDING

    Note over S,E: Pull Phase (lazy)
    E->>C: get()
    C->>C: recompute (only if DIRTY)
    C->>E: return fresh value
    E->>E: execute callback
```

**Push phase**: When a signal changes, "dirty" marks propagate eagerly through the entire downstream dependency graph. This is O(n) in the number of downstream nodes but involves no computation — only flag setting.

**Pull phase**: Computed values recompute only when actually read (lazy evaluation). If a computed is dirty but never read before the next change, it never recomputes. This is critical for performance in large graphs where many computed values exist but only a subset are actively consumed.

**Diamond problem resolution**: The push-pull model inherently solves the diamond problem (also called the glitch problem). Consider:

```
    A
   / \
  B   C
   \ /
    D
```

When A changes, both B and C are marked dirty (push). When D is read, it pulls from B and C, which pull from A. Since A's value is already committed, B and C compute consistently, and D never sees an intermediate state.

### 1.3 Implementations Across Frameworks

**Preact Signals** (`@preact/signals-core`):

- Uses doubly-linked list nodes for O(1) dependency add/remove without `Set` allocation
- Version counters on signals enable cheap staleness checks
- Batching defers effect execution to the end of the outermost `batch()` call
- The v1.2+ implementation reuses dependency nodes across re-evaluations, avoiding garbage creation

**Solid.js Signals**:

- `createSignal()` returns a `[getter, setter]` tuple — the getter is a function, not a property
- Fine-grained reactivity means signals update individual DOM nodes, not component trees
- `createMemo()` (equivalent to `computed`) is eagerly evaluated by default for consistency
- `createEffect()` runs synchronously on the first call, then reactively on subsequent changes

**Angular Signals** (Angular 18+, stable in 20+):

- `signal()`, `computed()`, and `effect()` are first-party Angular primitives
- Zoneless change detection (default since Angular 21, November 2025) eliminates Zone.js entirely
- Signals drive change detection directly — no more monkey-patching async operations
- `linkedSignal()` and `resource()` extend the model for derived state and async data

**Vue's Reactivity System**:

- Vue's internal reactivity (`ref`, `computed`, `watch`) is conceptually signal-based
- Uses `Proxy`-based tracking for `reactive()` objects and getter-based tracking for `ref()`
- `shallowRef()` is the recommended primitive for external state integration — only `.value` access triggers reactivity
- Vue exposes `triggerRef()` for manual notification when external state changes

### 1.4 Fine-Grained vs. Coarse-Grained Reactivity

| Aspect                  | Fine-Grained (Solid, Signals)    | Coarse-Grained (React, Vue components) |
| ----------------------- | -------------------------------- | -------------------------------------- |
| **Update granularity**  | Individual DOM nodes             | Component subtrees                     |
| **Re-render cost**      | Proportional to changed nodes    | Proportional to component tree size    |
| **Mental model**        | Reactive graph (declarative)     | Component lifecycle (imperative)       |
| **Overhead per signal** | Higher (tracking infrastructure) | Lower (batch at component level)       |
| **Best for**            | Frequent, localized updates      | Infrequent, broad updates              |
| **Framework examples**  | Solid, Svelte 5, Angular 18+     | React, Vue (component-level)           |

StateLoom's core implements fine-grained signal reactivity, but framework adapters bridge to each framework's native update model — React components re-render via `useSyncExternalStore`, Vue components update via `shallowRef`, and Solid passes signals directly.

---

## 2. Store/Atom/Proxy Paradigm Best Practices

### 2.1 Store Pattern (Zustand-Style)

Zustand pioneered the minimal store pattern that has become the de facto standard for React state management. Key patterns and their rationale:

**Single store with slices**:

```typescript
// Zustand pattern: single store, co-located state + actions
const useStore = create((set, get) => ({
  count: 0,
  increment: () => set((state) => ({ count: state.count + 1 })),
  reset: () => set({ count: 0 }),
}));
```

**Selector-based subscriptions**: Components subscribe to specific slices of state, preventing unnecessary re-renders:

```typescript
// Only re-renders when count changes, not when other state changes
const count = useStore((state) => state.count);
```

**Middleware composition**: Zustand's middleware wraps the state creator function, forming a pipeline:

```typescript
const useStore = create(
  devtools(persist((set, get) => ({ count: 0 }), { name: 'counter-storage' })),
);
```

**Zustand v5 changes** (released 2024-2025):

- Dropped React < 18 support, enabling native `useSyncExternalStore` (smaller bundle)
- Dropped TypeScript < 4.5 and ES5 support
- Focus on optimization rather than new features
- Bundle size approximately 1 KB gzipped

**Best practices derived from Zustand**:

| Practice                             | Rationale                                        |
| ------------------------------------ | ------------------------------------------------ |
| Co-locate state and actions          | Eliminates boilerplate, improves discoverability |
| Use selectors for subscriptions      | Prevents unnecessary re-renders                  |
| Shallow merge by default             | Matches developer intuition for partial updates  |
| No providers required                | Reduces setup friction, works outside React tree |
| Middleware as higher-order functions | Composable, type-safe, tree-shakeable            |

### 2.2 Atom Pattern (Jotai-Style)

Jotai implements bottom-up atomic state management inspired by Recoil, with significant improvements in API simplicity and TypeScript support.

**Primitive atoms**:

```typescript
const countAtom = atom(0); // Atom<number> — inferred
const userAtom = atom<User | null>(null); // Explicit generic for complex types
```

**Derived atoms** (computed state):

```typescript
const doubledAtom = atom((get) => get(countAtom) * 2);
const fullNameAtom = atom((get) => `${get(firstNameAtom)} ${get(lastNameAtom)}`);
```

**Write-only atoms** (actions):

```typescript
const incrementAtom = atom(
  null, // no read
  (get, set) => set(countAtom, get(countAtom) + 1),
);
```

**Async atoms** (Suspense integration):

```typescript
const fetchUserAtom = atom(async (get) => {
  const id = get(userIdAtom);
  const response = await fetch(`/api/users/${id}`);
  return response.json();
});
```

**Key Jotai patterns**:

| Pattern                    | Description                                                                      |
| -------------------------- | -------------------------------------------------------------------------------- |
| **Atom composition**       | Build complex state from simple atoms — dependency graph is implicit             |
| **Atom families**          | `atomFamily(param => atom(...))` for parameterized atoms                         |
| **Split read/write hooks** | `useAtomValue` (read-only) and `useSetAtom` (write-only) for render optimization |
| **Store isolation**        | Each `Provider` creates an isolated store — no shared global state for SSR       |
| **atomWithStorage**        | Built-in persistence via `jotai/utils`                                           |

**Jotai's architecture insight**: Atoms are config objects (recipes), not value containers. Values live in a Store (analogous to StateLoom's Scope). This separation enables SSR isolation — each server request gets its own store, and atom configs are safely shared.

### 2.3 Proxy Pattern (Valtio-Style)

Valtio uses ES6 Proxies to enable mutable-syntax state management with automatic immutable snapshots for rendering.

**Core pattern**:

```typescript
const state = proxy({
  user: { name: 'Alice', age: 30 },
  todos: [{ text: 'Learn', done: false }],
});

// Direct mutation — tracked automatically
state.user.name = 'Bob';
state.todos.push({ text: 'Build', done: false });

// Immutable snapshot for rendering
const snap = useSnapshot(state);
// snap is deeply frozen, structurally shared with previous snapshots
```

**Two-layer proxy architecture**:

1. **Write-tracking proxy** (on the source object): Intercepts `set` traps to detect mutations, increments a version counter, and notifies subscribers
2. **Read-tracking proxy** (on snapshots via `proxy-compare`): Tracks which properties are actually accessed during render, enabling automatic render optimization — components only re-render when accessed properties change

**Structural sharing in snapshots**: When `snapshot()` is called, Valtio performs a lazy copy-on-write traversal. Unchanged subtrees retain their previous reference, enabling `===` comparison for React's reconciliation:

```
Before mutation:           After state.user.name = 'Bob':
snap1 = {                  snap2 = {
  user: { name: 'Alice' }    user: { name: 'Bob' }  ← new object
  todos: [...]                todos: snap1.todos     ← same reference
}                          }
```

**Valtio best practices**:

| Practice                                     | Rationale                                       |
| -------------------------------------------- | ----------------------------------------------- |
| Use `snapshot()` in React, raw proxy outside | Snapshots are frozen and structurally shared    |
| Use `ref()` for non-proxy values             | DOM elements, class instances, external objects |
| Avoid `proxy()` for primitives               | Use signals/atoms for simple values             |
| Keep proxy objects shallow when possible     | Deep nesting increases proxy overhead           |
| Use `derive()` for computed state            | Avoids redundant recalculation                  |

### 2.4 Paradigm Comparison

| Dimension        | Store (Zustand)                    | Atom (Jotai)                        | Proxy (Valtio)                         |
| ---------------- | ---------------------------------- | ----------------------------------- | -------------------------------------- |
| **Mental model** | Single object with actions         | Composable atoms, bottom-up         | Mutable object, auto-tracked           |
| **Update style** | Immutable (set returns new object) | Immutable (set replaces atom value) | Mutable (direct assignment)            |
| **Subscription** | Selector-based                     | Per-atom                            | Property-access-based                  |
| **TypeScript**   | Curried generics, mutator tracking | Inference from initial value        | Proxy type inference                   |
| **Middleware**   | First-class (pipeline composition) | Via atom wrappers                   | Limited                                |
| **SSR**          | Manual scope management            | Provider-based isolation            | Manual proxy initialization            |
| **Best for**     | App-wide shared state              | Fine-grained, composable state      | Rapid prototyping, Vue/MobX developers |
| **Bundle size**  | ~1 KB                              | ~3.3 KB                             | ~3.5 KB                                |

---

## 3. Framework Integration Best Practices

### 3.1 React: `useSyncExternalStore` and Concurrent Mode

React 18 introduced `useSyncExternalStore` as the canonical way to integrate external state with React's concurrent rendering model. This hook solves the **tearing problem** — where concurrent rendering could cause different parts of the UI to read different versions of external state.

**The tearing problem**: In concurrent mode, React may pause rendering a component tree. If an external store updates during this pause, resumed rendering could mix stale and fresh state, causing visual inconsistencies.

**How `useSyncExternalStore` prevents tearing**: The hook calls `getSnapshot()` a second time before committing to the DOM during transition updates. If the value differs from the initial call, React restarts the update as a blocking (synchronous) render, ensuring consistency.

```typescript
import { useSyncExternalStore } from 'react';

function useSignal<T>(signal: Subscribable<T>): T {
  return useSyncExternalStore(
    signal.subscribe, // subscribe function
    signal.get, // getSnapshot (client)
    signal.get, // getServerSnapshot (SSR)
  );
}
```

**Critical requirements**:

| Requirement                               | Details                                                                   |
| ----------------------------------------- | ------------------------------------------------------------------------- |
| `subscribe` must be stable                | Memoize or define outside component to avoid re-subscriptions             |
| `getSnapshot` must return immutable value | If the value is an object, it must be referentially stable when unchanged |
| `getServerSnapshot` is required for SSR   | Omitting it causes errors in server-rendered content                      |
| Selector memoization                      | When using selectors, wrap in `useCallback` or extract to module scope    |

**Selector pattern for fine-grained subscriptions**:

```typescript
function useStoreSelector<T, S>(store: Store<T>, selector: (state: T) => S): S {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.getState()),
    () => selector(store.getState()),
  );
}
```

### 3.2 Vue: Composables and `shallowRef`

Vue's recommended pattern for integrating external state is via composables that wrap state in `shallowRef`:

```typescript
import { shallowRef, onScopeDispose, triggerRef } from 'vue';

export function useSignal<T>(signal: Subscribable<T>): Ref<T> {
  const ref = shallowRef(signal.get());
  const unsub = signal.subscribe((val) => {
    ref.value = val;
  });
  onScopeDispose(unsub);
  return ref;
}
```

**Why `shallowRef` over `ref`**:

| `ref()`                            | `shallowRef()`                        |
| ---------------------------------- | ------------------------------------- |
| Deep reactive proxy on `.value`    | Only `.value` access is reactive      |
| Wraps objects in `reactive()`      | Inner value stored as-is              |
| Performance cost for large objects | Minimal overhead                      |
| Triggers on deep mutations         | Only triggers on `.value` replacement |

`shallowRef` is explicitly recommended by Vue documentation for external state integration and for large data structures. VueUse consistently uses `shallowRef` for objects that are replaced rather than mutated.

**`triggerRef()` for manual notification**: When external state mutates in place (rare with signal-based stores), `triggerRef(ref)` forces Vue to treat the ref as changed.

**`onScopeDispose` for cleanup**: Unlike `onUnmounted`, `onScopeDispose` works in both component and non-component effect scopes (e.g., `effectScope()`), making it the correct cleanup mechanism for composables.

### 3.3 Solid: Fine-Grained Reactivity

Solid's reactivity model is the closest match to a signal-based core. Integration is nearly transparent:

```typescript
import { createSignal, onCleanup } from 'solid-js';

export function useSignal<T>(signal: Subscribable<T>): Accessor<T> {
  const [value, setValue] = createSignal(signal.get());
  const unsub = signal.subscribe(setValue);
  onCleanup(unsub);
  return value;
}
```

Because Solid uses fine-grained reactivity at the DOM level, each signal subscription updates only the specific DOM node that reads it — no component re-rendering occurs. This makes Solid the most natural host for a signal-based state library.

**Key consideration**: Solid's `createSignal` getter is a function (`value()`), not a property. StateLoom's `signal.get()` maps directly to this pattern without adaptation overhead.

### 3.4 Svelte 5: Runes

Svelte 5 replaced the compile-only store contract with runes — a signal-based reactivity system powered by a small runtime:

| Rune         | Purpose         | Equivalent   |
| ------------ | --------------- | ------------ |
| `$state()`   | Reactive state  | `signal()`   |
| `$derived()` | Computed value  | `computed()` |
| `$effect()`  | Side effect     | `effect()`   |
| `$props()`   | Component props | N/A          |

**Universal reactivity**: Runes work in `.svelte.js` and `.svelte.ts` files, enabling shared state across components without the old `writable`/`readable` store API.

**Svelte store contract compatibility**: Svelte's legacy store contract (`subscribe` method returning unsubscribe) still works. Since StateLoom's `Subscribable<T>` interface includes `subscribe()`, signals can work with Svelte's `$store` syntax with minimal adaptation:

```typescript
// A StateLoom signal already satisfies Svelte's store contract
// if subscribe returns an unsubscribe function
const count = signal(0);
// In Svelte: $count gives the current value
```

**Migration path**: Svelte 5 supports both runes and the legacy store contract. StateLoom should support both patterns — direct signal usage via runes for new code, and store-contract compatibility for gradual migration.

### 3.5 Angular 19+: Signals and Zoneless

Angular has undergone a fundamental shift from Zone.js-based change detection to signal-driven reactivity:

| Angular Version    | Signal Status                  | Zone.js Status                    |
| ------------------ | ------------------------------ | --------------------------------- |
| 18 (May 2024)      | Stable signals API             | Zoneless experimental             |
| 19 (November 2024) | `linkedSignal()`, `resource()` | Zoneless refined                  |
| 20 (May 2025)      | Signal-based forms preview     | Zoneless stable (20.2)            |
| 21 (November 2025) | Signal Forms experimental      | Zoneless default, Zone.js removed |

**Integration pattern** — convert `Subscribable<T>` to Angular's signal or `Observable`:

```typescript
import { signal as angularSignal, DestroyRef, inject } from '@angular/core';

export function fromSubscribable<T>(source: Subscribable<T>): Signal<T> {
  const s = angularSignal(source.get());
  const destroyRef = inject(DestroyRef);
  const unsub = source.subscribe((val) => s.set(val));
  destroyRef.onDestroy(unsub);
  return s;
}
```

**RxJS interop**: Angular's `toObservable()` and `toSignal()` utilities bridge between signals and RxJS Observables, enabling StateLoom signals to participate in existing RxJS-based architectures.

### 3.6 Framework Adapter Size Budget

A key StateLoom design principle is that framework adapters should be thin bridges (50-200 lines):

| Framework | Primary Mechanism               | Approximate Adapter Size |
| --------- | ------------------------------- | ------------------------ |
| React     | `useSyncExternalStore`          | ~100 lines               |
| Vue       | `shallowRef` + `onScopeDispose` | ~80 lines                |
| Solid     | `createSignal` + `onCleanup`    | ~60 lines                |
| Svelte    | Native store contract           | ~40 lines                |
| Angular   | `signal.set()` + `DestroyRef`   | ~120 lines               |

---

## 4. Middleware Architecture Patterns

### 4.1 Redux DevTools Protocol

The Redux DevTools Extension has become the de facto debugging standard adopted by Zustand, Valtio, MobX, Jotai, and others. The protocol works via `window.__REDUX_DEVTOOLS_EXTENSION__`:

**Connection lifecycle**:

```typescript
// 1. Connect to DevTools
const devtools = window.__REDUX_DEVTOOLS_EXTENSION__?.connect({
  name: 'MyStore',
  features: {
    jump: true, // time-travel
    skip: true, // action skipping
    reorder: true, // action reordering
  },
});

// 2. Initialize with current state
devtools?.init(store.getState());

// 3. Send actions as state changes
store.subscribe((state) => {
  devtools?.send({ type: 'setState' }, state);
});

// 4. Listen for time-travel dispatches
devtools?.subscribe((message) => {
  if (message.type === 'DISPATCH' && message.state) {
    store.setState(JSON.parse(message.state));
  }
});
```

**Protocol messages**:

| Message               | Direction           | Purpose                               |
| --------------------- | ------------------- | ------------------------------------- |
| `init(state)`         | Library to DevTools | Initialize state display              |
| `send(action, state)` | Library to DevTools | Report state change with action label |
| `DISPATCH`            | DevTools to Library | Time-travel, skip, reorder actions    |
| `JUMP_TO_STATE`       | DevTools to Library | Jump to specific state snapshot       |
| `TOGGLE_ACTION`       | DevTools to Library | Enable/disable specific action        |

**Best practices for DevTools integration**:

- **Action naming**: Infer action names from function names or accept explicit labels
- **State serialization**: Ensure all state is JSON-serializable for DevTools display
- **Batched updates**: Group multiple state changes within a batch into a single DevTools entry
- **Connection lifecycle**: Connect lazily (only when DevTools extension is detected), disconnect on store destroy

### 4.2 Persistence Strategies

Persistence middleware must handle versioning, migration, partial state, and async storage backends.

**State versioning and migration** (pattern proven by Zustand's persist middleware):

```typescript
persist({
  key: 'app-state',
  version: 3,
  migrate: (persisted, version) => {
    if (version < 2) {
      // v1 -> v2: rename field
      return { ...persisted, userName: persisted.name, name: undefined };
    }
    if (version < 3) {
      // v2 -> v3: add default
      return { ...persisted, theme: 'system' };
    }
    return persisted;
  },
  partialize: (state) => ({
    userName: state.userName,
    theme: state.theme,
    // Exclude transient state like isLoading
  }),
});
```

**Storage adapter contract** (synchronous and async):

```typescript
interface StorageAdapter {
  getItem(key: string): string | null | Promise<string | null>;
  setItem(key: string, value: string): void | Promise<void>;
  removeItem(key: string): void | Promise<void>;
}
```

This contract (borrowed from Zustand) accommodates both synchronous (`localStorage`) and asynchronous (`IndexedDB`, Redis) backends with the same interface.

**Storage backend comparison**:

| Backend          | Capacity   | Sync/Async | SSR-Safe | Use Case                      |
| ---------------- | ---------- | ---------- | -------- | ----------------------------- |
| `localStorage`   | ~5-10 MB   | Sync       | No       | Simple web persistence        |
| `sessionStorage` | ~5-10 MB   | Sync       | No       | Same-tab session state        |
| `IndexedDB`      | Large (GB) | Async      | No       | Large datasets, offline-first |
| `cookies`        | ~4 KB      | Sync       | Yes      | Auth tokens, SSR-needed state |
| Memory           | RAM        | Sync       | Yes      | Testing, SSR                  |
| Redis (HTTP)     | Large      | Async      | Yes      | Edge/serverless persistence   |

### 4.3 Cross-Tab Synchronization

`BroadcastChannel` enables state synchronization across browser tabs with minimal overhead:

**Core implementation pattern**:

```typescript
const channel = new BroadcastChannel('app-state');

// Send changes to other tabs
store.subscribe((state) => {
  if (!isReceiving) {
    // Loop prevention
    channel.postMessage({
      type: 'STATE_UPDATE',
      state: partialize(state),
      timestamp: Date.now(),
    });
  }
});

// Receive changes from other tabs
channel.onmessage = (event) => {
  isReceiving = true;
  store.setState(event.data.state);
  isReceiving = false;
};
```

**Conflict resolution strategies**:

| Strategy        | Description                            | Best For                        |
| --------------- | -------------------------------------- | ------------------------------- |
| Last-write-wins | Latest timestamp always wins           | Simple apps, non-critical state |
| Merge           | Deep merge with field-level timestamps | Collaborative editing           |
| Leader election | One tab is authoritative               | Complex state, API coordination |
| Custom resolver | User-provided conflict function        | Domain-specific logic           |

**Graceful degradation**: `BroadcastChannel` is unavailable in Node.js, Web Workers (in some implementations), and older browsers. The middleware should be a no-op when unavailable, with an optional `SharedWorker` or `localStorage` event fallback.

### 4.4 Undo/Redo Patterns

Two primary strategies for implementing undo/redo:

**Snapshot-based** (simple, memory-intensive):

```
History stack: [S0, S1, S2, S3]
                              ^-- current (index 3)

Undo: current = S2 (index 2)
Redo: current = S3 (index 3)
```

With structural sharing (via Immer or manual copy-on-write), unchanged subtrees share references across snapshots, dramatically reducing memory for large state trees.

**Command-based** (memory-efficient, requires explicit commands):

```typescript
interface Command<T> {
  execute(state: T): T;
  undo(state: T): T;
}

// Each action produces a reversible command
const setName: Command<State> = {
  execute: (state) => ({ ...state, name: 'Bob' }),
  undo: (state) => ({ ...state, name: 'Alice' }),
};
```

| Strategy | Memory                                   | Complexity                          | Arbitrary State Changes        |
| -------- | ---------------------------------------- | ----------------------------------- | ------------------------------ |
| Snapshot | Higher (mitigated by structural sharing) | Low                                 | Yes                            |
| Command  | Lower                                    | Higher (requires explicit commands) | No (only commanded operations) |

---

## 5. Performance Best Practices

### 5.1 Batching Strategies

Batching coalesces multiple synchronous state changes into a single notification cycle, preventing intermediate renders and redundant computations.

**Synchronous batching** (most common):

```typescript
batch(() => {
  count.set(1);
  name.set('Alice');
  theme.set('dark');
});
// Effects/subscriptions fire once after batch completes
```

**Microtask batching** (automatic):

```typescript
// Automatically batches multiple synchronous writes
// Effects scheduled via queueMicrotask after current synchronous execution
count.set(1);
name.set('Alice'); // Both changes batched into one notification
```

**Framework-level batching**:

| Framework | Built-in Batching                        | External Store Batching                                             |
| --------- | ---------------------------------------- | ------------------------------------------------------------------- |
| React 18+ | Automatic batching in all event handlers | `useSyncExternalStore` handles tearing                              |
| Vue       | `nextTick()` batches DOM updates         | `shallowRef` assignment is synchronous, but DOM updates are batched |
| Solid     | Automatic within `createEffect`          | Manual `batch()` for multiple signal writes                         |
| Angular   | Change detection cycles batch updates    | Signal writes are batched within change detection                   |

### 5.2 Lazy Evaluation

Lazy evaluation ensures computed values only recalculate when both (a) their dependencies have changed AND (b) they are actually read:

```
Signal A changes
  -> Computed B marked dirty (but not recomputed)
  -> Computed C marked dirty (but not recomputed)
  -> Effect D scheduled

Effect D runs:
  -> Reads C.get() -> C recomputes -> reads A.get() -> returns fresh value
  -> B is never read -> B never recomputes (saved work)
```

This is critical for large dependency graphs where many computed values exist but only a subset are actively consumed by the UI.

### 5.3 Structural Sharing

Structural sharing preserves referential identity for unchanged portions of state, enabling cheap equality checks (`===`) for React reconciliation and selector memoization.

**Copy-on-write with sharing**:

```
Original state:
{ user: { name: 'Alice' }, settings: { theme: 'dark' }, todos: [...] }

After changing user.name:
{ user: { name: 'Bob' },         // new object
  settings: originalSettings,     // same reference (===)
  todos: originalTodos            // same reference (===)
}
```

**Implementation approaches**:

| Approach                   | Library      | Mechanism                                                   |
| -------------------------- | ------------ | ----------------------------------------------------------- |
| Immer                      | `produce()`  | Proxy-based copy-on-write with automatic structural sharing |
| Manual spreading           | Zustand      | `{ ...state, field: newValue }` — manual but explicit       |
| Valtio snapshots           | `snapshot()` | Lazy traversal, unchanged subtrees retain references        |
| Persistent data structures | Immutable.js | Trie-based structural sharing (heavy library)               |

### 5.4 Selector Memoization

Selectors derive a subset of state and should be memoized to prevent re-computation on every state change:

```typescript
// Unmemoized — recomputes on every state change
const todos = useStore((state) => state.todos.filter((t) => !t.done));

// Memoized with computed signal — only recomputes when todos change
const activeTodos = computed(() => store.get().todos.filter((t) => !t.done));
```

**Memoization strategies**:

| Strategy                  | Description                                    | Trade-off                    |
| ------------------------- | ---------------------------------------------- | ---------------------------- |
| Signal-level `computed()` | Automatic dependency tracking, lazy evaluation | Per-signal overhead          |
| `Object.is` equality      | Skip notification if value unchanged           | Doesn't work for new objects |
| Shallow equality          | Compare object properties one level deep       | Good for selector results    |
| Custom equality function  | Domain-specific comparison logic               | Most flexible, most complex  |

### 5.5 Memory Leak Prevention

State management libraries are prone to memory leaks from uncleared subscriptions, orphaned effects, and retained closures.

**Defensive patterns**:

| Pattern                     | Mechanism                                                    | Used By                        |
| --------------------------- | ------------------------------------------------------------ | ------------------------------ |
| **Explicit disposal**       | `subscribe()` returns unsubscribe function                   | All libraries                  |
| **Framework cleanup hooks** | `useEffect` cleanup, `onScopeDispose`, `onCleanup`           | Framework adapters             |
| **Lazy activation**         | Stores activate on first subscriber, deactivate on last      | Nanostores                     |
| **WeakMap-based state**     | `WeakMap<AtomConfig, State>` — GC'd when config unreferenced | Jotai                          |
| **WeakRef safety net**      | `WeakRef` for long-lived subscriptions                       | Safety net (non-deterministic) |
| **FinalizationRegistry**    | Cleanup callback when object is garbage collected            | Cache invalidation             |

**`WeakRef` and `FinalizationRegistry` caveats**: These are appropriate for optional optimizations (cache cleanup, safety nets) but should never be the primary disposal mechanism. GC timing is non-deterministic — cleanup may happen much later than expected or not at all.

**StateLoom's approach**: Layered defense combining explicit disposal (primary), framework cleanup hooks (adapter-level), lazy activation (store-level), and `WeakMap`-based atom state (atom paradigm).

### 5.6 Tree-Shaking

Effective tree-shaking requires careful package design:

| Requirement                             | Implementation                                       |
| --------------------------------------- | ---------------------------------------------------- |
| `"sideEffects": false` in package.json  | Enables bundler to eliminate unused exports          |
| Named exports only (no default exports) | Enables static analysis of import usage              |
| No module-level side effects            | Initialization deferred to function calls            |
| Separate entry points for features      | `@stateloom/persist` separate from `@stateloom/core` |
| ESM output format                       | `"type": "module"` with `.mjs` extension             |

---

## 6. Developer Experience

### 6.1 TypeScript-First API Design

Modern state management libraries prioritize type inference over explicit annotation. Key patterns:

**Inference from initial value**:

```typescript
const count = signal(0); // Signal<number> — inferred
const user = signal<User | null>(null); // Explicit for union types
```

**Curried generics** (Zustand pattern for invariant types):

```typescript
// When TypeScript can't infer the full type from the initializer
const store = createStore<MyState>()((set, get) => ({ ... }));
```

**Middleware type composition** (tracking state mutations through middleware chain):

```typescript
type StateCreator<T, Mis extends Mutators = [], Mos extends Mutators = []> = (
  set: SetFn<T>,
  get: GetFn<T>,
  api: StoreApi<T>,
) => T;
```

**Selector return type inference**:

```typescript
const count = useStore(store, (state) => state.count); // number — inferred
const pair = useStore(store, (s) => [s.a, s.b] as const); // readonly [A, B]
```

### 6.2 JSDoc Standards

JSDoc serves as the primary in-editor documentation. Every exported function needs:

````typescript
/**
 * Creates a reactive signal with the given initial value.
 *
 * @param initialValue - The starting value of the signal
 * @param options - Optional configuration for equality and debugging
 * @returns A writable signal that notifies subscribers on change
 *
 * @example
 * ```typescript
 * const count = signal(0);
 * count.get(); // 0
 * count.set(5);
 * count.get(); // 5
 * ```
 *
 * @remarks
 * Uses `Object.is` for equality by default. Provide a custom `equals`
 * function in options to override. Setting a signal to the same value
 * (by equality) does not trigger notifications.
 */
export function signal<T>(initialValue: T, options?: SignalOptions<T>): Signal<T>;
````

### 6.3 Error Messages

Actionable error messages dramatically improve DX. Best practices from the ecosystem:

| Anti-pattern    | Better                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------- |
| "Invalid state" | "Cannot set signal value during computed evaluation. Move the set() call to an effect()."   |
| "Scope error"   | "Signal accessed outside a scope during SSR. Wrap your handler with runInScope()."          |
| "Type error"    | "Expected atom config, received atom value. Use atom(0), not the result of useAtomValue()." |

**Development-only errors**: Use `process.env.NODE_ENV !== 'production'` guards so error messages are stripped in production builds. This keeps the production bundle small while providing rich debugging in development.

### 6.4 DevTools Integration

Beyond Redux DevTools, modern state libraries provide custom inspection APIs:

| Library      | DevTools                          | Capabilities                                     |
| ------------ | --------------------------------- | ------------------------------------------------ |
| Zustand      | Redux DevTools middleware         | Time-travel, action log, state diff              |
| Jotai        | Jotai DevTools (separate package) | Atom graph visualization, value inspection       |
| Valtio       | Redux DevTools + `devtools()`     | Proxy state changes, snapshot diff               |
| Pinia        | Vue DevTools (built-in)           | Store inspection, time-travel, mutation tracking |
| Legend State | Custom DevTools panel             | Observable tree, performance profiling           |

StateLoom should support both Redux DevTools (for familiarity) and a custom inspector API (for advanced tooling like dependency graph visualization and performance profiling).

---

## 7. Competitive Analysis

### 7.1 Library Feature Matrix

| Feature               | Zustand           | Jotai             | Valtio             | Pinia        | Nanostores               | Legend State        | TanStack Store                     |
| --------------------- | ----------------- | ----------------- | ------------------ | ------------ | ------------------------ | ------------------- | ---------------------------------- |
| **Bundle (gzipped)**  | ~1 KB             | ~3.3 KB           | ~3.5 KB            | ~1.5 KB      | ~0.3 KB                  | ~4 KB               | ~2 KB                              |
| **Paradigm**          | Store             | Atom              | Proxy              | Store        | Atom                     | Observable          | Signal                             |
| **Signal-based core** | No                | No                | No                 | No           | No                       | Yes                 | Yes                                |
| **Framework support** | React (+ vanilla) | React             | React (+ vanilla)  | Vue only     | Multi-framework          | React, React Native | React, Vue, Solid, Angular, Svelte |
| **TypeScript**        | Excellent         | Excellent         | Good               | Excellent    | Good                     | Good                | Good                               |
| **Middleware**        | First-class       | Via atom wrappers | Limited            | Plugins      | Limited                  | Plugins             | Limited                            |
| **SSR**               | Manual            | Provider-based    | Manual             | Built-in     | Manual                   | Basic               | Manual                             |
| **Persistence**       | Middleware        | `atomWithStorage` | Manual             | Plugin       | `@nanostores/persistent` | First-class         | Manual                             |
| **DevTools**          | Redux DevTools    | Jotai DevTools    | Redux DevTools     | Vue DevTools | Logger                   | Custom              | Manual                             |
| **Cross-tab sync**    | Manual            | Manual            | Manual             | Manual       | Built-in                 | Built-in            | Manual                             |
| **Undo/redo**         | Manual            | Manual            | `proxyWithHistory` | Manual       | Manual                   | Manual              | Manual                             |

### 7.2 Individual Library Analysis

**Zustand** — The market leader for React state management.

- Strengths: Tiny bundle, minimal API, excellent middleware, large ecosystem, proven in production
- Weaknesses: React-centric (vanilla API exists but limited), no signal core, SSR requires manual setup
- v5 (2024-2025): Dropped React < 18, uses native `useSyncExternalStore`, smaller bundle

**Jotai** — Atomic state management for React.

- Strengths: Composable atoms, excellent TypeScript inference, Suspense integration, Provider isolation
- Weaknesses: React-only, no middleware pipeline, larger bundle than Zustand, steeper learning curve for derived atoms
- Rich extension ecosystem: tRPC, Immer, Query, XState, URQL, Optics, Relay

**Valtio** — Proxy-based mutable state for React.

- Strengths: Familiar mutable syntax, automatic render optimization, structural sharing snapshots
- Weaknesses: Proxy overhead for large objects, React-centric, limited middleware, SSR complexity
- Architecture insight: Two-layer proxy (write-tracking + read-tracking) enables automatic optimization

**Pinia** — The official Vue state management library.

- Strengths: Deep Vue integration, excellent DevTools, TypeScript-first, SSR-friendly, modular stores
- Weaknesses: Vue-only, no signal core, not useful outside Vue ecosystem
- v3 (2025): Dropped Vue 2, fully embraces Composition API, optimized TypeScript

**Nanostores** — Ultra-minimal framework-agnostic state.

- Strengths: 0.3 KB core, multi-framework support (React, Vue, Solid, Svelte, Angular), built-in persistence
- Weaknesses: No middleware pipeline, limited DevTools, no paradigm adapters, basic API
- Key insight: Proves that framework adapters can be extremely thin (~100 lines each)

**Legend State** — Performance-focused observable state.

- Strengths: Benchmark-leading performance, fine-grained reactivity, first-class persistence and sync
- Weaknesses: Larger bundle (~4 KB), React-focused, opinionated observable API, smaller community
- v3 changes: Shifted from `observer` HOC to `useValue` hook pattern based on React Compiler feedback

**TanStack Store** — Framework-agnostic reactive store.

- Strengths: Multi-framework (React, Vue, Solid, Angular, Svelte), fine-grained updates, ~2 KB, backed by TanStack ecosystem
- Weaknesses: Limited middleware, no paradigm adapters, smaller community, basic persistence
- Key insight: Validates the multi-framework reactive store concept

### 7.3 Bundle Size Comparison

```
Nanostores     ████                                     ~0.3 KB
Zustand        ██████████████                           ~1.0 KB
Pinia          █████████████████████                    ~1.5 KB
TanStack Store █████████████████████████████            ~2.0 KB
Jotai          ███████████████████████████████████████  ~3.3 KB
Valtio         ████████████████████████████████████████ ~3.5 KB
Legend State    ████████████████████████████████████████ ~4.0 KB
```

**StateLoom target**: ~1.5 KB core, with additive costs per package. A typical React app with store paradigm + persistence would load ~3.3 KB — competitive with Jotai while offering more functionality.

### 7.4 Framework Support Matrix

| Library        | React       | Vue         | Solid       | Svelte      | Angular     | Vanilla JS |
| -------------- | ----------- | ----------- | ----------- | ----------- | ----------- | ---------- |
| Zustand        | Native      | Community   | Community   | Community   | No          | Basic      |
| Jotai          | Native      | No          | No          | No          | No          | Store API  |
| Valtio         | Native      | No          | No          | No          | No          | `proxy()`  |
| Pinia          | No          | Native      | No          | No          | No          | No         |
| Nanostores     | Adapter     | Adapter     | Adapter     | Adapter     | Adapter     | Core       |
| Legend State   | Native      | No          | No          | No          | No          | Core       |
| TanStack Store | Adapter     | Adapter     | Adapter     | Adapter     | Adapter     | Core       |
| **StateLoom**  | **Adapter** | **Adapter** | **Adapter** | **Adapter** | **Adapter** | **Core**   |

### 7.5 Ecosystem and Community

| Library        | npm Weekly Downloads (approx.) | GitHub Stars (approx.) | Maintainers               | Age  |
| -------------- | ------------------------------ | ---------------------- | ------------------------- | ---- |
| Zustand        | 7M+                            | 50k+                   | pmndrs (Poimandres)       | 2019 |
| Jotai          | 2M+                            | 19k+                   | pmndrs                    | 2021 |
| Valtio         | 500k+                          | 9k+                    | pmndrs                    | 2021 |
| Pinia          | 3M+                            | 14k+                   | Vue core team             | 2020 |
| Nanostores     | 200k+                          | 5k+                    | Andrey Sitnik (PostCSS)   | 2021 |
| Legend State   | 30k+                           | 3k+                    | LegendApp                 | 2022 |
| TanStack Store | 100k+                          | 700+                   | TanStack (Tanner Linsley) | 2023 |

---

## 8. StateLoom's Positioning

### 8.1 Unique Value Proposition

StateLoom occupies a unique position in the state management landscape by combining capabilities that no single existing library offers:

```mermaid
graph TB
    subgraph "What Exists Today"
        Z["Zustand<br/>Store + Middleware<br/>React-only"]
        J["Jotai<br/>Atoms + Suspense<br/>React-only"]
        V["Valtio<br/>Proxy + Snapshots<br/>React-only"]
        N["Nanostores<br/>Multi-framework<br/>No paradigms"]
        T["TanStack Store<br/>Multi-framework<br/>No paradigms"]
    end

    subgraph "StateLoom's Unique Space"
        SL["Signal Core<br/>+ Store/Atom/Proxy paradigms<br/>+ 5 framework adapters<br/>+ Middleware pipeline<br/>+ SSR isolation"]
    end

    Z -.->|"paradigm"| SL
    J -.->|"paradigm"| SL
    V -.->|"paradigm"| SL
    N -.->|"multi-framework"| SL
    T -.->|"multi-framework"| SL
```

**The three-pillar value proposition**:

1. **Universal signal core**: A single reactive kernel powers all paradigms. Learn once, use everywhere. Aligned with TC39 Signals for future-proofing.

2. **Pick-your-paradigm**: Developers choose the mental model that matches their background — Zustand's store pattern, Jotai's atom composition, or Valtio's mutable proxies — without switching libraries.

3. **Framework-agnostic by architecture**: Every signal, computed, store, and atom implements the `Subscribable<T>` contract. Framework adapters are thin bridges (50-200 lines), not reimplementations.

### 8.2 Advantages Over Competitors

| Gap in Ecosystem                                  | How StateLoom Fills It                                                                            |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Zustand/Jotai/Valtio are React-only               | StateLoom supports React, Vue, Solid, Svelte, Angular from day one                                |
| Nanostores/TanStack have no paradigm adapters     | StateLoom offers store, atom, and proxy paradigms on a shared core                                |
| No library offers SSR isolation by default        | StateLoom's Scope model (inspired by Effector's Fork API) makes per-request isolation the default |
| Middleware systems are library-specific           | StateLoom's typed middleware pipeline works across all paradigms                                  |
| Framework adapters are often community-maintained | StateLoom maintains all five framework adapters as first-party packages                           |
| Libraries don't align with TC39 Signals           | StateLoom's API mirrors the TC39 proposal, enabling zero-change migration                         |

### 8.3 Target Audience

| Audience                           | Why StateLoom                                                         |
| ---------------------------------- | --------------------------------------------------------------------- |
| **React developers using Zustand** | Familiar store API + signals + SSR isolation + multi-framework option |
| **React developers using Jotai**   | Familiar atom API + store/proxy options + SSR + middleware            |
| **Vue developers**                 | Pinia alternative with signal core + multi-framework portability      |
| **Solid developers**               | Natural signal fit + store/atom paradigms + middleware                |
| **Multi-framework teams**          | Single state library across all frameworks in a monorepo              |
| **SSR-heavy applications**         | First-class scope isolation eliminates serverless data leakage        |

### 8.4 Competitive Bundle Analysis

StateLoom's modular architecture means developers pay only for what they use:

| Use Case                    | Packages Needed                                     | Total Size (approx.) |
| --------------------------- | --------------------------------------------------- | -------------------- |
| Signals only                | `@stateloom/core`                                   | ~1.5 KB              |
| Store + React               | `core` + `store` + `react`                          | ~2.3 KB              |
| Store + React + persistence | `core` + `store` + `react` + `persist`              | ~3.3 KB              |
| Atoms + React               | `core` + `atom` + `react`                           | ~2.5 KB              |
| Proxy + Vue                 | `core` + `proxy` + `vue`                            | ~2.5 KB              |
| Full ecosystem (React)      | `core` + `store` + `react` + `persist` + `devtools` | ~4.1 KB              |

For the most common use case (store + React + persistence at ~3.3 KB), StateLoom is competitive with Jotai (~3.3 KB) while offering significantly more functionality (middleware, SSR isolation, paradigm choice).

### 8.5 Risk Factors and Mitigations

| Risk                                              | Impact                           | Mitigation                                                                 |
| ------------------------------------------------- | -------------------------------- | -------------------------------------------------------------------------- |
| TC39 Signals proposal stalls or changes           | API alignment becomes irrelevant | Core API is independently useful; changes would be at implementation level |
| Zustand adds multi-framework support              | Reduces differentiation          | StateLoom's paradigm unification and SSR isolation remain unique           |
| React Server Components reduce client state needs | Smaller addressable market       | Cross-framework support ensures relevance beyond React ecosystem           |
| Bundle size exceeds targets                       | Competitive disadvantage         | Strict size budgets per package, automated size checks in CI               |
| Community adoption is slow                        | Limited ecosystem contributions  | First-party maintenance of all packages, comprehensive documentation       |

---

## References

### TC39 and Standards

- [TC39 Signals Proposal](https://github.com/tc39/proposal-signals)
- [TC39 Proposals Tracker](https://github.com/tc39/proposals)

### Libraries

- [Zustand](https://github.com/pmndrs/zustand) — [Zustand v5 Announcement](https://pmnd.rs/blog/announcing-zustand-v5)
- [Jotai](https://jotai.org/)
- [Valtio](https://valtio.dev/)
- [Pinia](https://pinia.vuejs.org/)
- [Nanostores](https://github.com/nanostores/nanostores)
- [Legend State](https://legendapp.com/open-source/state/v3/)
- [TanStack Store](https://github.com/TanStack/store)

### Framework Documentation

- [React — useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore)
- [Vue — Reactivity in Depth](https://vuejs.org/guide/extras/reactivity-in-depth.html)
- [Solid — Fine-Grained Reactivity](https://docs.solidjs.com/advanced-concepts/fine-grained-reactivity)
- [Svelte 5 — Runes ($state)](https://svelte.dev/docs/svelte/$state)
- [Angular — Zoneless Change Detection](https://angular.dev/guide/zoneless)

### Signals Implementations

- [Preact Signals](https://preactjs.com/guide/v10/signals/)
- [Angular Signals — Angular 21](https://www.infoq.com/news/2025/11/angular-21-released/)
- [Redux DevTools Extension API](https://github.com/zalmoxisus/redux-devtools-extension/blob/master/docs/API/Methods.md)

### Memory Management

- [MDN — Memory Management](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Memory_management)
- [MDN — WeakRef](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/WeakRef)
