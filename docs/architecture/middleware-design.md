# Middleware Design

::: warning Moved
This document has been split into individual per-package design docs. See the pages below for the content that was previously here.
:::

## Overview

For the cross-cutting `Middleware<T>` interface, pipeline composition, hook execution order, structural typing, lifecycle, and composition patterns, see:

- [Middleware Overview](./middleware-overview.md)

## Individual Middleware Design

- [Devtools Design](./devtools-design.md) — Redux DevTools bridge, time-travel, logger, inspector
- [Persist Design](./persist-design.md) — hydration flow, `StorageAdapter`, versioning, migration
- [History Design](./history-design.md) — undo/redo stacks, `isTimeTraveling` guard, reactive signals
- [Immer Design](./immer-design.md) — HOF wrapping, draft detection, `produceState`
- [Telemetry Design](./telemetry-design.md) — non-blocking observation, timer resolution, filters
- [Tab Sync Design](./tab-sync-design.md) — `BroadcastChannel`, sender ID, loop prevention

## Platform Backends

- [Server Design](./server-design.md) — LRU-cached scope management, `ManagedScope`, fork/dispose
- [Persist Redis Design](./persist-redis-design.md) — async Redis `StorageAdapter`, BYO client, TTL

## Cross-References

- [Architecture Overview](./architecture-overview.md) — where middleware fits in the layer structure
- [Store Design](./store-design.md) — how the middleware pipeline is constructed and invoked
- [Core Design](./core-design.md) — `signal` and `batch` primitives that middleware uses
