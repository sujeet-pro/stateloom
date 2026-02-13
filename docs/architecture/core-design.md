# Core Design

Low-level design for `@stateloom/core` — the reactive kernel that every other package in the StateLoom ecosystem builds on.

## Overview

The core package implements a push-pull hybrid reactive system with four primitives: `signal`, `computed`, `effect`, and `batch`, plus `Scope` for SSR isolation. At its heart is a dependency graph built from doubly-linked `Link` nodes that connect sources (signals, computed) to consumers (computed, effects). This document covers the internal data structures, algorithms, and scheduling strategy.

```mermaid
graph TB
    subgraph "Core Primitives"
        signal["signal(value)"]
        computed["computed(fn)"]
        effect["effect(fn)"]
        batch["batch(fn)"]
        scope["createScope()"]
    end

    subgraph "Internal Infrastructure"
        graph_mod["Dependency Graph<br/>Link / SourceNode / ConsumerNode"]
        tracking["Tracking Context<br/>startTracking / track / endTracking"]
        propagation["Dirty Propagation<br/>propagateChange / propagateMaybeDirty"]
        scheduler["Scheduler<br/>scheduleEffect / flushEffects"]
        notifications["Notification Queue<br/>queueNotification / flushNotifications"]
    end

    signal --> graph_mod
    computed --> graph_mod
    computed --> tracking
    effect --> tracking
    effect --> scheduler
    signal --> propagation
    computed --> propagation
    batch --> scheduler
    batch --> notifications
```

## Dependency Graph Data Structure

The graph is built from three node types connected by `Link` objects. Each `Link` participates in **two** doubly-linked lists simultaneously — the source's subscriber list and the consumer's dependency list — enabling O(1) add/remove without `Set` allocation overhead.

### Link Node

```typescript
interface Link {
  source: SourceNode;
  consumer: ConsumerNode;
  prevSub: Link | undefined; // source's subscriber list
  nextSub: Link | undefined;
  prevDep: Link | undefined; // consumer's dependency list
  nextDep: Link | undefined;
  version: number; // source version when last validated
}
```

### SourceNode and ConsumerNode

```typescript
interface SourceNode {
  firstSub: Link | undefined;
  lastSub: Link | undefined;
  version: number; // bumped on each value change
}

interface ConsumerNode {
  firstDep: Link | undefined;
  lastDep: Link | undefined;
  flags: number; // dirty state + scheduling flags
  notify(): void;
}
```

A `computed` is both a `SourceNode` (downstream nodes depend on it) and a `ConsumerNode` (it tracks upstream dependencies). A `signal` is only a `SourceNode`. An `effect` is only a `ConsumerNode`.

```mermaid
graph LR
    subgraph "Signal (SourceNode only)"
        S["version: 3<br/>firstSub → lastSub"]
    end

    subgraph "Computed (Source + Consumer)"
        C["version: 1<br/>firstSub → lastSub<br/>firstDep → lastDep<br/>flags: CLEAN"]
    end

    subgraph "Effect (ConsumerNode only)"
        E["firstDep → lastDep<br/>flags: CLEAN"]
    end

    S -->|"Link"| C
    C -->|"Link"| E
```

## Dirty State Machine

Each consumer carries a `flags` field that encodes its current state as a bitmask. The dirty state determines whether the consumer needs to recompute or re-execute.

```mermaid
stateDiagram-v2
    [*] --> DIRTY: creation
    CLEAN --> MAYBE_DIRTY: upstream computed notified
    CLEAN --> DIRTY: upstream signal changed
    MAYBE_DIRTY --> CLEAN: sources unchanged (pull check)
    MAYBE_DIRTY --> DIRTY: source confirmed changed
    DIRTY --> CLEAN: recomputed / re-executed
    DIRTY --> DISPOSED: dispose()
    CLEAN --> DISPOSED: dispose()
    MAYBE_DIRTY --> DISPOSED: dispose()
```

**Flag constants:**

| Flag          | Value | Meaning                                           |
| ------------- | ----- | ------------------------------------------------- |
| `CLEAN`       | `0`   | Up-to-date, no recomputation needed               |
| `MAYBE_DIRTY` | `1`   | Upstream computed notified — needs version check  |
| `DIRTY`       | `2`   | Upstream signal changed — must recompute          |
| `NOTIFIED`    | `4`   | Effect is queued for execution (scheduling dedup) |
| `DISPOSED`    | `8`   | Permanently stopped, should never run again       |

Flags are combined with bitwise operations. For example, an effect that is dirty and queued has `flags = DIRTY | NOTIFIED = 6`.

## Push-Pull Hybrid Algorithm

The core reactivity algorithm has two distinct phases:

### Push Phase (Eager Dirty Marking)

When a signal value changes, dirty marks propagate eagerly through the subscriber list. This happens synchronously inside `signal.set()`:

1. Signal increments its `version`
2. `propagateChange(source)` walks the subscriber list
3. Each subscriber transitions: `CLEAN` -> `DIRTY` (with `notify()` call), or `MAYBE_DIRTY` -> `DIRTY` (silent upgrade)
4. Computed nodes that receive a notification call `propagateMaybeDirty()` on their own subscriber list — this marks downstream consumers as `MAYBE_DIRTY` (not confirmed dirty yet)

```mermaid
sequenceDiagram
    participant App
    participant S as signal A
    participant C1 as computed B
    participant C2 as computed C
    participant E as effect D

    App->>S: set(newValue)
    Note over S: version++
    S->>C1: propagateChange: mark DIRTY
    C1->>C1: notify()
    C1->>C2: propagateMaybeDirty: mark MAYBE_DIRTY
    C2->>C2: notify()
    C2->>E: propagateMaybeDirty: mark MAYBE_DIRTY
    E->>E: notify(): scheduleEffect
```

### Pull Phase (Lazy Recomputation)

Computed values recompute only when read. When a `MAYBE_DIRTY` computed is accessed via `.get()`, it walks its dependency list checking whether any source's `version` has actually changed:

```typescript
// Simplified refresh logic in ComputedImpl
#refresh(): void {
  if (flags & MAYBE_DIRTY) {
    if (!checkSourcesChanged(consumer)) {
      flags = CLEAN;
      return; // no recomputation needed
    }
  }
  // Recompute
  startTracking(consumer);
  const newValue = fn();
  endTracking(consumer);
  if (newValue !== cachedValue) {
    version++;
    propagateChange(source);
  }
}
```

`checkSourcesChanged()` is the key pull operation. For each dependency link, it calls `refresh()` on any computed sources (ensuring they are up-to-date first), then compares `link.version` against `source.version`. Any mismatch means the consumer must recompute.

### Diamond Problem Resolution

Consider: signal `A` feeds computed `B` and computed `C`, both of which feed computed `D`.

1. **Push**: `A.set()` marks `B` DIRTY and `C` DIRTY
2. **Push**: `B.notify()` marks `D` as MAYBE_DIRTY; `C.notify()` sees `D` already has a dirty flag, no re-notification
3. **Pull**: When `D.get()` is called, `checkSourcesChanged()` refreshes `B` first (which recomputes), then refreshes `C` (which recomputes), then `D` recomputes with both updated values

This guarantees `D` never sees an intermediate state where only `B` or only `C` has updated.

## Link Recycling

During re-evaluation of a consumer, the dependency list from the previous evaluation is available for reuse. This avoids creating new `Link` objects (and the associated GC pressure) when the dependency set hasn't changed.

The algorithm uses a **cursor-based scan**:

1. `startTracking(consumer)` saves the old dependency chain and sets a cursor at its head
2. Each `track(source)` call during evaluation:
   - **Fast path**: cursor matches this source — splice from old chain, append to new chain (O(1))
   - **Slow path**: linear search through old chain for matching source
   - **Miss**: create new `Link`, subscribe to source
3. `endTracking(consumer)` removes all remaining old links (stale dependencies) from their source subscriber lists

```mermaid
flowchart TB
    A["track(source) called"] --> B{Cursor matches source?}
    B -->|Yes| C["Splice link from old chain<br/>Append to new chain<br/>Advance cursor"]
    B -->|No| D{Search old chain for source}
    D -->|Found| E["Splice from old chain<br/>Append to new chain"]
    D -->|Not found| F["Create new Link<br/>Add to source subscriber list<br/>Append to new chain"]
    C --> G["Update link.version"]
    E --> G
    F --> G
```

The fast path handles the common case where dependencies are read in the same order across evaluations. The tracking context supports **nesting** via a `trackingStack` — computed nodes read during another computed's evaluation save and restore the parent's tracking state.

## Signal Implementation

`SignalImpl` wraps a value with a `SourceNode` and a subscriber `Set`:

- **`get()`**: Calls `track(source)` for dependency tracking, returns value
- **`set(value)`**: Checks equality via `Object.is` (or custom `equals`). If changed: stores value, bumps `source.version`, wraps propagation in `startBatch`/`endBatch`, calls `propagateChange(source)`, schedules subscriber notification
- **`subscribe(callback)`**: Adds callback to a `Set`. Returns an unsubscribe function
- **`update(fn)`**: Shorthand for `set(fn(get()))`

Each `set()` wraps its propagation in an internal batch. Outside an explicit `batch()`, this means effects and subscriber callbacks run synchronously at the end of `set()`. Inside an explicit `batch()`, the internal batch nests and flushing defers to the outermost batch.

Subscriber notifications use a `#notificationQueued` flag to deduplicate — multiple `set()` calls in a batch produce only one notification callback.

## Computed Implementation

`ComputedImpl` acts as both source and consumer. Key internal fields:

- `#source: SourceNode & { refresh() }` — downstream nodes depend on this
- `#consumer: ConsumerNode` — tracks upstream dependencies
- `#fn: () => T` — derivation function
- `#value: T` — cached result
- `#hasValue: boolean` — whether computed at least once

**Creation**: Consumer starts with `flags = DIRTY`, so the first `get()` triggers computation.

**`get()`**: Calls `track(source)` for downstream tracking, then `#refresh()`:

1. CLEAN: return cached value (no work)
2. MAYBE_DIRTY: call `checkSourcesChanged()` — if unchanged, mark CLEAN and return cached
3. DIRTY: `startTracking` -> `fn()` -> `endTracking`. If new value differs from cached, bump `source.version`, `propagateChange()`, notify subscribers

**`notify()`** (called by upstream change): calls `propagateMaybeDirty(source)`. This is the key difference from signals — a computed's change is _uncertain_ until recomputation, so downstream gets MAYBE_DIRTY, not DIRTY.

**Error handling**: If `fn()` throws, `endTracking` runs in the catch path so tracking state is properly restored. The error propagates to the caller of `get()`.

## Effect Implementation

`EffectImpl` implements `RunnableConsumer` — a `ConsumerNode` with a `run()` method the scheduler can call.

- **Creation**: Starts with `flags = DIRTY`, runs synchronously in the constructor
- **`notify()`**: Calls `scheduleEffect(this)` to queue for async execution
- **`run()`**: Checks flags — skips if DISPOSED or CLEAN. For MAYBE_DIRTY, checks sources first. Runs cleanup from previous execution, then `startTracking` -> `fn()` -> `endTracking`. If `fn` returns a function, stores it as cleanup
- **`dispose()`**: Sets DISPOSED flag, runs final cleanup, calls `removeAllDeps()` to disconnect from all sources

Effects support **cleanup functions**: if the effect body returns a function, that function is called before each re-execution and on disposal. This enables resource management (abort controllers, event listeners, timers).

## Batch Implementation

Batching coalesces multiple signal writes into a single notification cycle:

```mermaid
sequenceDiagram
    participant App
    participant Batch as Batch Counter
    participant NQ as Notification Queue
    participant EQ as Effect Queue

    App->>Batch: startBatch() depth: 0 to 1
    App->>App: signal.set(a)
    Note over NQ: subscriber callbacks queued
    Note over EQ: effects queued with NOTIFIED flag
    App->>App: signal.set(b)
    Note over NQ: more callbacks queued
    App->>Batch: endBatch() depth: 1 to 0
    Batch->>NQ: flushNotifications()
    Note over NQ: all queued callbacks run
    Batch->>EQ: flushEffects()
    Note over EQ: all queued effects run
```

**Key behaviors:**

- **Nested batches**: Only the outermost `endBatch()` triggers flushing (depth must reach 0)
- **Flush order**: Subscriber notifications first, then effects
- **Values are immediate**: `signal.get()` inside a batch returns the new value before flushing
- **Error safety**: `batch()` uses try/finally so flushing always happens
- **Re-entrant**: Effects that schedule more effects during flush are processed in subsequent rounds (uses `splice(0)` pattern to drain the queue)

The effect scheduler uses `queueMicrotask` when outside a batch. The `NOTIFIED` flag prevents duplicate scheduling — an effect already in the queue is not added again. The `DISPOSED` flag causes queued effects to be skipped during flush.

## Scope Implementation

Scopes provide per-request state isolation for SSR environments.

`ScopeImpl` uses a `Map<Subscribable<unknown>, unknown>` keyed by subscribable identity, with an optional parent scope for inheritance:

```mermaid
flowchart TB
    A["scope.get(signal)"] --> B{Local Map has signal?}
    B -->|Yes| C["Return scoped value"]
    B -->|No| D{Has parent scope?}
    D -->|Yes| E["Delegate to parent.get(signal)"]
    D -->|No| F["Fall back to signal.get()"]
```

- **`fork()`**: Creates `new ScopeImpl(this)` — child inherits parent values, can override independently
- **`get(subscribable)`**: Checks local Map, then parent chain, then global `.get()`
- **`set(signal, value)`**: Stores in local Map only (does not propagate to parent)
- **`serialize()`**: Iterates the Map, mapping each subscribable to a stable auto-incrementing key via a module-level `WeakMap`

**`runInScope(scope, fn)`**: Sets a module-level `currentScope`, runs `fn`, restores previous scope in `finally`. Supports nesting — inner scopes take precedence.

## Design Decisions

### Why Doubly-Linked Lists Instead of Sets

`Set<Link>` would work but creates per-source overhead. The doubly-linked list gives O(1) add/remove with zero allocation (the `Link` object itself serves as the list node). This matters for fine-grained reactivity where thousands of signals may exist.

### Why MAYBE_DIRTY Exists

Without MAYBE_DIRTY, every upstream change would force recomputation of all downstream computed nodes, even when the intermediate computed's value doesn't actually change (e.g., `computed(() => items.get().length)` when items are swapped but length stays the same). MAYBE_DIRTY enables the "check before recompute" optimization.

### Why Each set() Has an Internal Batch

Wrapping every `set()` in `startBatch`/`endBatch` ensures that subscriber notifications and effects always run after the full propagation of a single write. Without this, subscriber callbacks could fire in the middle of propagation, seeing partially-updated state.

### Why Effects Run Synchronously (Not via Microtask)

Each `signal.set()` wraps propagation in an internal batch, and `endBatch()` flushes effects synchronously. This means effects re-execute at the end of the triggering `set()` call. The `queueMicrotask` path only applies when effects are scheduled outside a batch (which is rare in practice). This design ensures predictable ordering and avoids the "stale read" problem where code after `set()` runs before effects.

## Scope Isolation Model

Scopes provide isolated state universes for SSR. Each server request creates a scope so state is never shared between requests:

```mermaid
stateDiagram-v2
    [*] --> Created: createScope()
    Created --> Active: runInScope(scope, fn)
    Active --> Active: scope.set(signal, value)
    Active --> Active: scope.get(signal)
    Active --> Forked: scope.fork()
    Active --> Serialized: serializeScope(scope)
    Forked --> Active: Child scope inherits parent
    Serialized --> [*]: JSON sent to client

    state Active {
        [*] --> ReadLocal: scope.get()
        ReadLocal --> CheckParent: Not in local Map
        CheckParent --> GlobalFallback: No parent scope
        ReadLocal --> ReturnValue: Found in local Map
        CheckParent --> ReturnValue: Found in parent
        GlobalFallback --> ReturnValue: signal.get()
    }
```

## Performance Considerations

| Concern                | Strategy                                                                                                                     | Complexity                 |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| **Memory allocation**  | Link recycling reuses nodes across re-evaluations                                                                            | O(1) per reused link       |
| **GC pressure**        | Doubly-linked lists avoid Map/Set overhead per dependency                                                                    | O(1) add/remove            |
| **Glitch prevention**  | Push-pull hybrid ensures consistent state without topological sorting                                                        | No O(n log n) sort         |
| **Notification dedup** | NOTIFIED flag prevents duplicate effect scheduling; `#notificationQueued` on signals prevents duplicate subscriber callbacks | O(1) flag check            |
| **Batch overhead**     | Simple counter — zero allocation for nesting                                                                                 | O(1) per nest level        |
| **Scope overhead**     | `Map.has()` per read (fast path); lazy allocation (only stores overridden values)                                            | O(k) where k = scope depth |
| **Bundle size**        | ~1.5 KB gzipped; zero platform APIs; uses only `queueMicrotask`, `Object.is`, `Set`, `WeakMap`                               | —                          |

### Memory Patterns

| Primitive  | Per-Instance Allocation                          | When GC-Eligible                               |
| ---------- | ------------------------------------------------ | ---------------------------------------------- |
| `signal`   | 1 object + 1 SourceNode + 1 Set                  | When no external references remain             |
| `computed` | 1 object + 1 SourceNode + 1 ConsumerNode + 1 Set | When no external references and no subscribers |
| `effect`   | 1 object (ConsumerNode) + Links per dependency   | After `dispose()` and `removeAllDeps()`        |
| `Link`     | 1 object per dependency edge                     | When consumer is re-evaluated or disposed      |
| `Scope`    | 1 object + 1 Map (entries only for overrides)    | When scope reference is dropped                |

## Cross-References

- [Architecture Overview](./architecture-overview.md) — where core fits in the layer structure
- [Design Philosophy](./design-philosophy.md) — why push-pull hybrid was chosen
- [Store Design](./store-design.md) — how stores wrap core signals
- [Atom Design](./atom-design.md) — how atoms resolve to core signals/computed in a scope
- [Proxy Design](./proxy-design.md) — how per-property signals integrate with the graph
- [API Reference: `@stateloom/core`](../api/core/README.md) — consumer-facing documentation
