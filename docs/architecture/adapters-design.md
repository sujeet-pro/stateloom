# Adapters Design

::: warning Moved
This document has been split into individual per-framework design docs. See the pages below for the content that was previously here.
:::

## Overview

For the cross-cutting adapter contract, bridging patterns, SSR integration, and selection guide, see:

- [Framework Adapters Overview](./adapters-overview.md)

## Individual Framework Adapter Design

- [React Adapter Design](./react-design.md) — `useSyncExternalStore`, selector memoization, `ScopeProvider`
- [Vue Adapter Design](./vue-design.md) — `shallowRef` + `effect()`, plugin, `provideScope`/`useScope`
- [Solid Adapter Design](./solid-design.md) — dual subscription, `createSignal`, `ScopeContext`
- [Svelte Adapter Design](./svelte-design.md) — `toReadable`/`toWritable`, Svelte store contract, `setScope`/`getScope`
- [Angular Adapter Design](./angular-design.md) — `toAngularSignal`, `toObservable`, `fromObservable`, `injectStore`, DI

## Cross-References

- [Architecture Overview](./architecture-overview.md) — where adapters fit in the layer structure
- [Core Design](./core-design.md) — `Subscribable<T>` contract that all adapters bridge
