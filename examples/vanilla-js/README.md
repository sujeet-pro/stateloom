# StateLoom Vanilla JS Example

A plain TypeScript + Vite application demonstrating all four StateLoom paradigms without any framework.

## What's Demonstrated

### Counter (Signals + Computed + Batch)

- `signal()` for primitive reactive state
- `computed()` for derived values (doubled, quadrupled)
- `effect()` for reactive DOM updates
- `batch()` for coalescing multiple updates into one notification

### Todo List (Store + Logger Middleware)

- `createStore()` with co-located state and actions
- `logger` middleware from `@stateloom/devtools` for console logging
- `store.subscribe()` for rendering on state changes

### User Profile (Atoms + Derived)

- `atom()` for independent reactive values
- `derived()` for computed atom values
- `effect()` to drive DOM from atom changes

### Settings (Proxy + Snapshot)

- `observable()` for mutable proxy state
- `snapshot()` for immutable reads
- `subscribe()` for proxy change notifications
- Direct property mutation triggers reactivity

## Running

```bash
pnpm install
pnpm dev
```

## Building

```bash
pnpm build
pnpm preview
```
