# StateLoom Vue Example

A Vue 3 + Vite example demonstrating StateLoom state management.

## Components

- **Counter** -- `signal` + `computed` + `effect` via `useSignal`
- **TodoList** -- `createStore` with `devtools` and `persist` middleware via `useStore`
- **UserProfile** -- `atom` + `derived` composition via `useSignal`
- **ProxyState** -- `observable` + `snapshot` for mutable state

## Running

```bash
pnpm install
pnpm --filter example-vue-vite dev
```
