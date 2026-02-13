# StateLoom Solid Example

A SolidJS + Vite example demonstrating StateLoom state management with fine-grained reactivity.

## Components

- **Counter** -- `signal` + `computed` + `effect` via `useSignal`
- **TodoList** -- `createStore` with `devtools` and `persist` middleware via `useStore`
- **UserProfile** -- `atom` + `derived` composition via `useSignal`
- **ProxyState** -- `observable` + `snapshot` for mutable state

## Running

```bash
pnpm install
pnpm --filter example-solid-vite dev
```
