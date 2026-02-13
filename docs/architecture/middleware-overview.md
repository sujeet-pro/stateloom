# Middleware Overview

Cross-cutting patterns shared by all middleware packages — the `Middleware<T>` interface, pipeline composition model, hook execution order, structural typing, lifecycle management, and composition patterns. Per-middleware implementation details live in individual middleware design docs.

## Overview

Middleware adds cross-cutting concerns (persistence, devtools, undo/redo, synchronization, analytics) to stores without modifying the store implementation. Each middleware implements a set of lifecycle hooks that intercept store operations. Middleware packages depend only on `@stateloom/core` as a peer dependency — they use structural typing to match the store's `Middleware<T>` interface without importing `@stateloom/store`.

```mermaid
graph TB
    subgraph "Store Layer"
        createStore["createStore(creator, options)"]
    end

    subgraph "Middleware Layer"
        MW["Middleware&lt;T&gt; interface"]
        DT["@stateloom/devtools"]
        PS["@stateloom/persist"]
        HI["@stateloom/history"]
        IM["@stateloom/immer"]
        TM["@stateloom/telemetry"]
        TS["@stateloom/tab-sync"]
        SV["@stateloom/server"]
    end

    subgraph "Platform Layer"
        SA["StorageAdapter"]
        LS["localStorage"]
        IDB["indexedDB"]
        MEM["memoryStorage"]
        Redis["@stateloom/persist-redis"]
    end

    createStore --> MW
    MW --> DT
    MW --> PS
    MW --> HI
    MW --> IM
    MW --> TM
    MW --> TS
    MW --> SV
    PS --> SA
    SA --> LS
    SA --> IDB
    SA --> MEM
    SA --> Redis
```

The middleware layer sits between the store paradigm (Layer 2) and platform backends (Layer 5). Middleware packages are independent of each other — they can be composed in any combination without conflicts.

## Middleware Interface

The `Middleware<T>` interface defines five optional hooks:

```typescript
interface Middleware<T> {
  readonly name: string;
  readonly init?: (api: MiddlewareAPI<T>) => void;
  readonly onSet?: (api: MiddlewareAPI<T>, next: SetFn<T>, partial: Partial<T>) => void;
  readonly onGet?: (api: MiddlewareAPI<T>, key: keyof T) => void;
  readonly onSubscribe?: (api: MiddlewareAPI<T>, listener: Listener<T>) => Listener<T>;
  readonly onDestroy?: (api: MiddlewareAPI<T>) => void;
}
```

| Hook          | When Called                      | Purpose                                                 |
| ------------- | -------------------------------- | ------------------------------------------------------- |
| `init`        | After store is fully constructed | One-time setup (connect to devtools, read from storage) |
| `onSet`       | On each `setState` call          | Intercept writes (log, persist, record history)         |
| `onGet`       | Reserved for proxy paradigms     | Intercept reads                                         |
| `onSubscribe` | When a listener is registered    | Wrap/transform listener callbacks                       |
| `onDestroy`   | When store is destroyed          | Cleanup (disconnect, clear caches)                      |

The `MiddlewareAPI<T>` provides read/write access to the store:

```typescript
interface MiddlewareAPI<T> {
  getState(): T;
  setState: SetStateFn<T>;
  getInitialState(): T;
  subscribe(listener: Listener<T>): () => void;
}
```

Middleware receives this API via the `init` hook and through each `onSet` call. The API is the same for all middleware — it does not vary by middleware type or position in the chain.

## Composition Model

Middleware is composed into a pipeline around the raw `setState` function. The first middleware in the array is the outermost wrapper.

### Pipeline Construction

The chain is built bottom-up (last middleware wraps first, then second-to-last wraps that, etc.):

```typescript
function buildSetChain<T>(rawSet, middlewares, api): SetFn<T> {
  let chain = rawSet;
  for (let i = middlewares.length - 1; i >= 0; i--) {
    if (middlewares[i].onSet) {
      const nextSet = chain;
      const onSet = middlewares[i].onSet;
      chain = (partial) => {
        onSet(api, nextSet, partial);
      };
    }
  }
  return chain;
}
```

### Execution Flow

```mermaid
sequenceDiagram
    participant App
    participant Logger as logger.onSet
    participant DT as devtools.onSet
    participant Persist as persist.onSet
    participant Raw as rawSet

    Note over App,Raw: middleware: [logger, devtools, persist]
    App->>Logger: setState({ count: 1 })
    Logger->>Logger: console.log('prev:', getState())
    Logger->>DT: next({ count: 1 })
    DT->>DT: capture prevState
    DT->>Persist: next({ count: 1 })
    Persist->>Raw: next({ count: 1 })
    Raw->>Raw: Object.assign + signal.set()
    Note over Persist: persistState() — write to storage
    Note over DT: connection.send(action, state)
    Logger->>Logger: console.log('next:', getState())
```

Each `onSet` receives `next` — calling it passes the update to the next middleware. **Not calling `next` blocks the update entirely**, which is useful for:

- **Validation**: reject invalid state transitions
- **Debouncing**: delay writes
- **Time-travel**: replace partial with a full snapshot

### Hook Wrapping Direction

| Hook          | Direction                              | Effect                                                |
| ------------- | -------------------------------------- | ----------------------------------------------------- |
| `onSet`       | Outermost first (before/after pattern) | First middleware sees the call first and returns last |
| `onSubscribe` | Outermost first                        | First middleware wraps last                           |
| `init`        | Array order (first to last)            | Sequential initialization                             |
| `onDestroy`   | Array order (first to last)            | Sequential cleanup                                    |

The `onSet` before/after pattern means a middleware can execute logic both before and after the rest of the chain by placing code before and after the `next()` call. This is essential for logging (log prev before, log next after), devtools (capture prevState before, send to extension after), and persist (pass through first, then persist).

## Structural Typing

Middleware packages avoid importing `@stateloom/store` at runtime. Instead, they declare their own interfaces that structurally match the store's types:

```typescript
// In @stateloom/persist/src/types.ts
interface PersistMiddlewareAPI<T> {
  getState(): T;
  setState(partial: Partial<T> | ((state: T) => Partial<T>)): void;
  getInitialState(): T;
  subscribe(listener: PersistListener<T>): () => void;
}
```

TypeScript's structural typing makes this assignable to the store's `MiddlewareAPI<T>` without an explicit `extends` relationship. This keeps middleware in Layer 4 (depends only on core) rather than Layer 2 (paradigm layer), preserving the layered architecture.

The runtime cost is zero — structural typing is resolved entirely at compile time.

## Middleware Lifecycle

```mermaid
sequenceDiagram
    participant CS as createStore()
    participant MW1 as Middleware 1
    participant MW2 as Middleware 2
    participant Store

    Note over CS: Store construction
    CS->>CS: Build middleware chain

    Note over CS: Step 7: Initialize middleware
    CS->>MW1: init(api)
    CS->>MW2: init(api)

    Note over CS: Normal operation
    Store->>MW1: onSet(api, next, partial)
    MW1->>MW2: next(partial)
    MW2->>Store: next(partial) to rawSet

    Note over CS: Destruction
    Store->>MW1: onDestroy(api)
    Store->>MW2: onDestroy(api)
```

Key lifecycle ordering:

1. **Chain before init**: The middleware chain is built before `init` is called, so middleware can call `setState` during `init` (e.g., persist rehydrating from storage)
2. **Init after store is operational**: `init` is called after the store is fully constructed — the signal exists, listeners are connected, and the middleware chain is active
3. **Destroy before clear**: `onDestroy` is called before listeners are cleared, so middleware can still read state and perform cleanup operations

### Lifecycle State Diagram

Each middleware instance transitions through well-defined states:

```mermaid
stateDiagram-v2
    [*] --> Declared: const mw = persist(options)
    Declared --> Chained: createStore builds onSet chain
    Chained --> Initialized: mw.init(api) called
    Initialized --> Active: Store fully operational

    state Active {
        [*] --> Idle
        Idle --> Intercepting: setState called
        Intercepting --> BeforeNext: onSet pre-processing
        BeforeNext --> PassThrough: next(partial)
        PassThrough --> AfterNext: onSet post-processing
        AfterNext --> Idle
    }

    Active --> Destroyed: store.destroy()
    Destroyed --> [*]: mw.onDestroy(api)
```

## Composition Patterns

Middleware `onSet` hooks fall into three categories based on how they interact with the `next()` call.

### Pattern: Filtering (Validation)

A middleware that conditionally blocks state transitions by not calling `next()`:

```mermaid
flowchart LR
    A["setState({ count: -1 })"] --> B["validator.onSet"]
    B --> C{count >= 0?}
    C -->|Yes| D["next(partial)"]
    C -->|No| E["Blocked — no next() call"]
    D --> F["State updated"]
```

Use cases: schema validation, authorization checks, rate limiting.

### Pattern: Transformation (Normalization)

A middleware that modifies the partial before passing it through:

```mermaid
flowchart LR
    A["setState({ name: '  Alice  ' })"] --> B["normalizer.onSet"]
    B --> C["Trim whitespace"]
    C --> D["next({ name: 'Alice' })"]
    D --> E["State updated with normalized value"]
```

Use cases: input normalization, default value injection, field coercion.

### Pattern: Side-Effect (Logging/Telemetry)

A middleware that observes without modifying the update:

```mermaid
flowchart LR
    A["setState(partial)"] --> B["telemetry.onSet"]
    B --> C["Record timestamp + partial"]
    C --> D["next(partial)"]
    D --> E["State updated"]
    E --> F["Send telemetry event"]
```

Use cases: logging, analytics, performance measurement, debugging.

All three patterns can be combined in the same middleware (e.g., validate, normalize, then log), and multiple middleware of different patterns compose naturally in the pipeline.

## When to Use Each Middleware

| Need                                   | Package                                           | Key Feature                                                     |
| -------------------------------------- | ------------------------------------------------- | --------------------------------------------------------------- |
| State inspection in browser            | `@stateloom/devtools`                             | Redux DevTools Extension bridge with time-travel                |
| Persist to localStorage/sessionStorage | `@stateloom/persist`                              | Built-in browser storage adapters with versioning and migration |
| Persist to Redis                       | `@stateloom/persist` + `@stateloom/persist-redis` | HTTP (Upstash-compatible) + TCP Redis adapters                  |
| Undo/redo                              | `@stateloom/history`                              | Snapshot-based with reactive `canUndo`/`canRedo` signals        |
| Cross-tab synchronization              | `@stateloom/tab-sync`                             | BroadcastChannel with loop prevention and field filtering       |
| Mutable update syntax                  | `@stateloom/immer`                                | Immer `produce()` integration for `set()`                       |
| Analytics/metrics                      | `@stateloom/telemetry`                            | `onStateChange` callbacks with duration measurement             |

### Middleware Independence

All middleware packages are independent of each other. They can be composed in any combination:

```typescript
import { createStore } from '@stateloom/store';
import { devtools } from '@stateloom/devtools';
import { persist } from '@stateloom/persist';
import { history } from '@stateloom/history';

const store = createStore(creator, {
  middleware: [devtools({ name: 'MyStore' }), persist({ key: 'my-store' }), history()],
});
```

The order matters: the first middleware is outermost. In this example, devtools sees every state change (including persist rehydration and history undo/redo), persist writes after every successful update, and history records before persist writes.

### Related Non-Middleware Packages

Two packages in the ecosystem layer are not middleware but work alongside middleware:

| Package              | Role                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------ |
| `@stateloom/server`  | Server-side scope management (TTL-based, LRU-evicting) — not a `Middleware<T>` implementor |
| `@stateloom/testing` | Test utilities (`createTestScope`, `mockStore`) — not a `Middleware<T>` implementor        |

## Performance Considerations

| Concern                    | Strategy                                                                   | Cost                                           |
| -------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------- |
| **Middleware overhead**    | One closure call per middleware per setState                               | O(m) per write, m = middleware count           |
| **History memory**         | Bounded by `maxDepth` (default: 100); oldest entries evicted               | O(d) where d = maxDepth                        |
| **Persist writes**         | One storage write per setState; async adapters don't block                 | O(1) sync, O(1) async (non-blocking)           |
| **Devtools serialization** | JSON.parse/stringify only for time-travel operations                       | O(n) where n = state size, only on time-travel |
| **Structural typing**      | Zero runtime cost — resolved at compile time                               | 0                                              |
| **Error isolation**        | All storage/serialization errors caught; store continues in-memory         | Graceful degradation                           |
| **Tab-sync messages**      | One BroadcastChannel postMessage per setState; loop prevention avoids echo | O(1) per write                                 |
| **Telemetry measurement**  | `performance.now()` for duration; configurable sampling rate               | O(1) per write when enabled                    |

## Cross-References

### Individual Middleware Design Docs

- [Devtools Design](./devtools-design.md) — Redux DevTools bridge, time-travel guard, action name derivation
- [Persist Design](./persist-design.md) — hydration flow, storage adapters, versioning, migration
- [History Design](./history-design.md) — snapshot stacks, undo/redo mechanics, reactive signals
- [Immer Design](./immer-design.md) — Immer `produce()` integration with `set()`
- [Telemetry Design](./telemetry-design.md) — state change callbacks, duration measurement
- [Tab-Sync Design](./tab-sync-design.md) — BroadcastChannel, loop prevention, field filtering

### Related Package Design Docs

- [Server Design](./server-design.md) — server-side scope management (non-middleware)
- [Persist-Redis Design](./persist-redis-design.md) — Redis storage adapter (platform backend)

### Architecture Docs

- [Architecture Overview](./architecture-overview.md) — where middleware fits in the layer structure
- [Store Design](./store-design.md) — how the middleware pipeline is constructed and invoked
- [Core Design](./core-design.md) — `signal` and `batch` primitives that middleware uses
- [Layer Scoping](./layer-scoping.md) — boundary rules (middleware depends only on core)
- [Design Philosophy](./design-philosophy.md) — composition-over-configuration principle
