# Store Design

Low-level design for `@stateloom/store` — the Zustand-like store paradigm adapter. Covers the store architecture, setState flow, middleware pipeline composition, bootstrap sequence, and subscription model.

## Overview

The store paradigm wraps a core `signal` internally, providing a familiar single-object state management API. Developers define state and actions in a creator function, and the store manages reactivity, middleware composition, and lifecycle. The store implements `Subscribable<T>` via the underlying signal, so it integrates directly with framework adapters.

```mermaid
graph TB
    subgraph "@stateloom/store"
        createStore["createStore(creator, options)"]
        StoreApi["StoreApi&lt;T&gt;"]
        MW["Middleware Pipeline"]
    end

    subgraph "@stateloom/core"
        sig["signal&lt;T&gt;"]
        Sub["Subscribable&lt;T&gt;"]
    end

    createStore --> StoreApi
    StoreApi --> sig
    StoreApi -.->|implements| Sub
    MW --> StoreApi
```

## Store Architecture

A store is a collection of closures over shared mutable state. The `createStore` function returns a `StoreApi<T>` object whose methods (`getState`, `setState`, `subscribe`, `destroy`) are all closures that close over the same variables:

```typescript
// Closed-over mutable state
let state: T;
let isDestroyed: boolean;
let signalRef: Signal<T> | undefined;
let setFn: SetFn<T>;
const listeners: Set<Listener<T>>;
```

The `StoreApi<T>` extends `Subscribable<T>`:

- **`get()`** / **`getState()`**: Read the current state via the internal signal (triggers dependency tracking)
- **`setState(partial)`**: Update state via the middleware pipeline
- **`subscribe(listener)`**: Register a `(state, prevState)` callback
- **`getInitialState()`**: Returns the original state from the creator (frozen snapshot)
- **`destroy()`**: Tear down listeners, invoke middleware `onDestroy`, disconnect signal

## setState Flow

The `setState` function accepts either a partial object or an updater function, resolves it, and routes it through the active set pipeline:

```mermaid
flowchart TB
    A["setState(partialOrFn)"] --> B{Is destroyed?}
    B -->|Yes| Z["No-op"]
    B -->|No| C{typeof partial === 'function'?}
    C -->|Yes| D["resolved = partial(state)"]
    C -->|No| E["resolved = partial"]
    D --> F["setFn(resolved)"]
    E --> F
    F --> G["Middleware onSet chain"]
    G --> H["rawSet: Object.assign + signal.set()"]
    H --> I["Signal propagation"]
    I --> J["Listener notification with prev/next"]
```

### Shallow Merge Semantics

State updates use `Object.assign({}, currentState, partial)`:

```typescript
const rawSet: SetFn<T> = (partial) => {
  state = Object.assign({}, state, partial) as T;
  stateSignal.set(state);
};
```

This always creates a new object reference, ensuring that:

- Subscribers always see a new reference (useful for React's `useSyncExternalStore`)
- Equality checks on the state object itself always detect changes
- Unchanged properties retain their original references (shallow structural sharing)

## Middleware Pipeline

Middleware hooks form a chain around `setState`. The pipeline is built bottom-up so that the first middleware in the array is the outermost wrapper:

```mermaid
sequenceDiagram
    participant App
    participant MW1 as Middleware[0] (logger)
    participant MW2 as Middleware[1] (devtools)
    participant Raw as rawSet

    App->>MW1: setFn(partial)
    MW1->>MW1: console.log('prev:', getState())
    MW1->>MW2: next(partial)
    MW2->>MW2: capture prevState
    MW2->>Raw: next(partial)
    Raw->>Raw: Object.assign + signal.set()
    MW2->>MW2: send to devtools extension
    MW1->>MW1: console.log('next:', getState())
```

### Chain Construction

```typescript
function buildSetChain<T>(
  rawSet: SetFn<T>,
  middlewares: readonly Middleware<T>[],
  api: StoreApi<T>,
): SetFn<T> {
  let chain: SetFn<T> = rawSet;
  // Build from last to first (bottom-up)
  for (let i = middlewares.length - 1; i >= 0; i--) {
    const mw = middlewares[i];
    if (mw?.onSet !== undefined) {
      const nextSet = chain;
      const onSet = mw.onSet;
      chain = (partial) => {
        onSet(api, nextSet, partial);
      };
    }
  }
  return chain;
}
```

Each `onSet` receives three arguments:

1. `api` — the full `MiddlewareAPI<T>` for reading state and subscribing
2. `next` — call this to pass the update to the next middleware (or `rawSet`)
3. `partial` — the resolved partial state

**Important**: A middleware must call `next(partial)` to propagate the update. Omitting the call blocks the update entirely (useful for filtering, validation, or debouncing).

### Hook Execution Order

| Hook          | Execution Order                                      | Wrapping Direction |
| ------------- | ---------------------------------------------------- | ------------------ |
| `onSet`       | First middleware is outermost (before/after pattern) | Built bottom-up    |
| `onSubscribe` | First middleware is outermost wrapper                | Wrapped bottom-up  |
| `init`        | First to last (array order)                          | Sequential         |
| `onDestroy`   | First to last (array order)                          | Sequential         |

## Bootstrap Sequence

Store creation follows a carefully ordered sequence to handle circular references between the creator function, middleware, and signal:

```mermaid
sequenceDiagram
    participant CS as createStore()
    participant Creator as creator(set, get)
    participant Signal as signal&lt;T&gt;
    participant MW as Middleware

    Note over CS: Step 1: pre-signal setFn
    CS->>Creator: creator(setState, getState)
    Note over Creator: set() calls use pre-signal rawSet<br/>(Object.assign only, no signal)
    Creator->>CS: returns initial state T

    Note over CS: Step 2: build StoreApi object
    CS->>CS: const api = { get, getState, setState, ... }

    Note over CS: Step 3: create signal
    CS->>Signal: signal(state)
    Note over CS: signalRef = stateSignal

    Note over CS: Step 4: post-signal rawSet
    CS->>CS: rawSet = Object.assign + stateSignal.set()

    Note over CS: Step 5: build middleware chain
    CS->>CS: setFn = buildSetChain(rawSet, middlewares, api)

    Note over CS: Step 6: connect signal to listeners
    CS->>Signal: subscribe(forwarding listener)

    Note over CS: Step 7: init middleware
    CS->>MW: mw.init(api) for each middleware
```

**Why two phases for `setFn`?** During creator execution (step 1), the signal doesn't exist yet. If the creator calls `set()` (common for initializing computed state), those calls use a pre-signal `setFn` that does `Object.assign` only. After the signal is created (step 3-5), `setFn` is replaced with the full middleware chain that also updates the signal.

## Subscription Model

Store subscriptions provide `(state, prevState)` tracking via a forwarding listener on the internal signal:

```typescript
let prevState = state;
const signalUnsub = stateSignal.subscribe((newState) => {
  if (isDestroyed) return;
  const prev = prevState;
  prevState = newState;
  for (const listener of listeners) {
    listener(newState, prev);
  }
});
```

The `subscribe` method wraps listeners through the middleware `onSubscribe` chain (bottom-up) before adding them to the listener set:

```typescript
const subscribe = (listener: Listener<T>): (() => void) => {
  if (isDestroyed) return noop;
  let wrappedListener = listener;
  for (let i = middlewares.length - 1; i >= 0; i--) {
    if (mw.onSubscribe) {
      wrappedListener = mw.onSubscribe(api, wrappedListener);
    }
  }
  listeners.add(wrappedListener);
  return () => {
    listeners.delete(wrappedListener);
  };
};
```

This allows middleware to transform, filter, or decorate notifications (e.g., a devtools middleware logging every notification).

## Destroy Lifecycle

```mermaid
flowchart TB
    A["store.destroy()"] --> B{Already destroyed?}
    B -->|Yes| Z["No-op"]
    B -->|No| C["isDestroyed = true"]
    C --> D["Invoke mw.onDestroy(api) for each middleware"]
    D --> E["listeners.clear()"]
    E --> F["signalUnsub() — disconnect from signal"]
```

After destruction:

- `setState` becomes a no-op (checked via `isDestroyed`)
- `subscribe` returns a no-op unsubscribe
- `getState` still works (returns the last state via the signal)

## Design Decisions

### Why a Signal Backs the Store

Using a core `signal` means the store automatically participates in the reactive graph. Store reads inside `computed()` or `effect()` are tracked as dependencies, enabling derived state that spans paradigms (e.g., a computed that reads from both a store and a raw signal).

### Why Object.assign Instead of Spread

`Object.assign({}, state, partial)` is functionally identical to `{ ...state, ...partial }` but is marginally faster in most engines and avoids edge cases with `Symbol` keys.

### Why Middleware Receives Resolved Partials

The public `setState` resolves updater functions before passing to the middleware chain. This means middleware always receives a `Partial<T>` object, never a function. This simplifies middleware implementation — middleware doesn't need to handle both cases.

### Why Structural Typing for Middleware

Middleware packages (`@stateloom/persist`, `@stateloom/history`) declare their own `MiddlewareAPI<T>` types that structurally match the store's `MiddlewareAPI<T>`. This avoids a runtime import of `@stateloom/store`, keeping middleware packages independent of the paradigm layer (they only peer-depend on `@stateloom/core`).

## Store Lifecycle State Diagram

A store transitions through well-defined lifecycle states:

```mermaid
stateDiagram-v2
    [*] --> Creating: createStore(creator, options)
    Creating --> PreSignal: Step 1: Run creator
    PreSignal --> Building: Step 2-5: Build API + signal + chain
    Building --> Initializing: Step 6-7: Connect signal + init middleware
    Initializing --> Active: Store fully operational
    Active --> Active: setState / subscribe / getState
    Active --> Destroyed: destroy()
    Destroyed --> [*]

    state Active {
        [*] --> Ready
        Ready --> Processing: setState(partial)
        Processing --> MiddlewareChain: Route through middleware
        MiddlewareChain --> RawSet: next(partial) reaches rawSet
        RawSet --> SignalUpdate: Object.assign + signal.set()
        SignalUpdate --> NotifyListeners: Signal propagates
        NotifyListeners --> Ready
    }
```

## When to Use Store vs Other Paradigms

| Scenario                         | Store                            | Atom          | Proxy         |
| -------------------------------- | -------------------------------- | ------------- | ------------- |
| Single state object with actions | **Best fit**                     | Awkward       | Possible      |
| Middleware (persist, devtools)   | **Built-in**                     | Not supported | Not supported |
| Selector-based reads             | **Native**                       | Via derived   | Via snapshot  |
| Multiple independent values      | Possible but verbose             | **Best fit**  | Possible      |
| Mutable update syntax            | Via Immer middleware             | No            | **Best fit**  |
| SSR isolation                    | Via scope                        | Via AtomScope | Via scope     |
| Redux DevTools                   | **Native** (devtools middleware) | Manual        | Manual        |

## Performance Considerations

| Concern                  | Strategy                                                        | Cost                                |
| ------------------------ | --------------------------------------------------------------- | ----------------------------------- |
| **Object allocation**    | One new object per `setState` call (via `Object.assign`)        | O(k) where k = number of state keys |
| **Listener iteration**   | `Set` iteration — no array copy per notification                | O(n) where n = listener count       |
| **Middleware overhead**  | Closure chain — one function call per middleware per `setState` | O(m) where m = middleware count     |
| **Destroyed guard**      | Single boolean check at entry points                            | O(1)                                |
| **Signal integration**   | Single signal per store — minimal reactive graph overhead       | 1 signal node in graph              |
| **Selector memoization** | Framework adapters cache `(state, selection)` pairs             | O(1) cache hit                      |

## Cross-References

- [Architecture Overview](./architecture-overview.md) — where store fits in the layer structure
- [Core Design](./core-design.md) — signal and batch internals that store depends on
- [Middleware Overview](./middleware-overview.md) — pipeline composition, persist, devtools
- [Adapters Overview](./adapters-overview.md) — how `useStore` hooks bridge to frameworks
- [API Reference: `@stateloom/store`](../api/store/README.md) — consumer-facing documentation
