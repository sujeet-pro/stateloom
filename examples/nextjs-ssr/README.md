# StateLoom Next.js SSR Example

Demonstrates how to use StateLoom with Next.js 15 App Router for both client-side state management and server-side rendering with scope isolation.

## What Each Demo Shows

### Counter (`/counter`)

- **`useSignal`**: Subscribe to StateLoom signals in React components
- **`computed`**: Derived values that auto-update when dependencies change
- Client-side only state management

### Todos (`/todos`)

- **`useStore`**: Subscribe to a StateLoom store with selector support
- **`persist` middleware**: State persistence (uses memory storage for the demo)
- Store paradigm with co-located actions

### SSR Demo (`/ssr-demo`)

The full SSR lifecycle:

1. **Server scope creation**: `createServerScope` from `@stateloom/server` manages per-request scopes with LRU eviction and TTL
2. **State initialization**: `runInScope` + `scope.set()` to initialize scoped signal values on the server
3. **Serialization**: `serializeScope` converts scoped state to a plain object for transfer
4. **Client hydration**: `ScopeProvider` + `createScope` + `scope.set()` to restore state on the client
5. **Redis integration**: `redisStorage` from `@stateloom/persist-redis` with a mock client (swap for real Redis in production)

## Running

```bash
# From the monorepo root
pnpm install
pnpm build

# Start the dev server
cd examples/nextjs-ssr
pnpm dev
```

## Key StateLoom APIs Used

| API                                             | Package                    | Purpose                                 |
| ----------------------------------------------- | -------------------------- | --------------------------------------- |
| `useSignal`                                     | `@stateloom/react`         | Subscribe to signals in React           |
| `useStore`                                      | `@stateloom/react/store`   | Subscribe to store state with selectors |
| `ScopeProvider`                                 | `@stateloom/react`         | Provide scope context for SSR hydration |
| `useScopeContext`                               | `@stateloom/react`         | Read the current scope in a component   |
| `signal` / `computed`                           | `@stateloom/core`          | Core reactive primitives                |
| `createScope` / `runInScope` / `serializeScope` | `@stateloom/core`          | SSR scope lifecycle                     |
| `createStore`                                   | `@stateloom/store`         | Store with co-located actions           |
| `persist`                                       | `@stateloom/persist`       | State persistence middleware            |
| `createServerScope`                             | `@stateloom/server`        | Memory-bounded server scope manager     |
| `redisStorage`                                  | `@stateloom/persist-redis` | Redis-backed storage adapter            |
