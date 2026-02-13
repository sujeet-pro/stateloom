# StateLoom Angular Example

Demonstrates all StateLoom Angular adapter features with Angular 19 standalone components.

## What Each Demo Shows

### Counter (`/counter`)

- **`toAngularSignal`**: Bridge a StateLoom signal to an Angular signal for template binding
- **`toObservable`**: Convert a StateLoom signal to an RxJS Observable
- **`computed`**: Derived reactive values that auto-update when dependencies change

### Todos (`/todos`)

- **`injectStore`**: Inject a StateLoom store as an Angular signal (with selector support)
- **`persist` middleware**: Persist store state to storage
- **`devtools` middleware**: Connect to Redux DevTools for time-travel debugging
- **`logger` middleware**: Log state transitions to the console

### User Profile (`/user`)

- **Atom paradigm**: Use atoms for fine-grained reactive state
- **`fromObservable`**: Bridge an RxJS Observable into a StateLoom Subscribable
- **`derived` atoms**: Compose multiple atoms into derived values

### Settings (`/settings`)

- **Proxy paradigm**: Deeply-proxied mutable state via `observable()`
- **`snapshot`**: Immutable, structurally-shared snapshots for rendering
- **`subscribe`**: Low-level proxy mutation listener
- Direct property mutation (no `.set()` needed)

### Scope (`/scope`)

- **`provideStateloomScope`** / **`injectScope`**: Angular DI scope access
- **`createScope`** / **`runInScope`**: Creating and using isolated scopes
- **`serializeScope`**: Serializing scoped state for SSR transfer
- Scope isolation: scoped values do not affect the global signal

### Tab Sync (`/tab-sync`)

- **`broadcast` middleware**: Cross-tab state synchronization via BroadcastChannel
- **Filter option**: Control which state fields are broadcast
- **Conflict resolution**: Last-write-wins strategy
- Open the page in multiple tabs to see changes sync in real time

## Running

```bash
# From the monorepo root
pnpm install
pnpm build

# Start the dev server
cd examples/angular
pnpm start
```

## Key StateLoom APIs Used

| API                                             | Package               | Purpose                                |
| ----------------------------------------------- | --------------------- | -------------------------------------- |
| `toAngularSignal`                               | `@stateloom/angular`  | Bridge signal to Angular signal        |
| `toObservable`                                  | `@stateloom/angular`  | Bridge signal to RxJS Observable       |
| `fromObservable`                                | `@stateloom/angular`  | Bridge RxJS Observable to Subscribable |
| `injectStore`                                   | `@stateloom/angular`  | Inject store as Angular signal with DI |
| `provideStateloomScope`                         | `@stateloom/angular`  | Provide scope via Angular DI           |
| `injectScope`                                   | `@stateloom/angular`  | Read the current scope                 |
| `signal` / `computed`                           | `@stateloom/core`     | Core reactive primitives               |
| `createScope` / `runInScope` / `serializeScope` | `@stateloom/core`     | SSR scope lifecycle                    |
| `createStore`                                   | `@stateloom/store`    | Store with co-located actions          |
| `atom` / `derived`                              | `@stateloom/atom`     | Atom-based state paradigm              |
| `observable` / `snapshot` / `subscribe`         | `@stateloom/proxy`    | Proxy-based state paradigm             |
| `persist`                                       | `@stateloom/persist`  | State persistence middleware           |
| `devtools` / `logger`                           | `@stateloom/devtools` | DevTools and logging middleware        |
| `broadcast`                                     | `@stateloom/tab-sync` | Cross-tab state synchronization        |
