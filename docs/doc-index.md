# StateLoom Documentation

This folder contains all design, architecture, and guideline documentation for the `@stateloom/*` SDK.

## Structure

```
docs/
├── architecture/           # Design philosophy, architecture overview, per-package design
│   ├── design-philosophy.md
│   ├── architecture-overview.md
│   ├── layer-scoping.md
│   ├── core-design.md
│   ├── store-design.md
│   ├── atom-design.md
│   ├── proxy-design.md
│   ├── adapters-overview.md    # Cross-cutting adapter patterns
│   ├── react-design.md
│   ├── vue-design.md
│   ├── solid-design.md
│   ├── svelte-design.md
│   ├── angular-design.md
│   ├── middleware-overview.md   # Cross-cutting middleware patterns
│   ├── devtools-design.md
│   ├── persist-design.md
│   ├── history-design.md
│   ├── immer-design.md
│   ├── telemetry-design.md
│   ├── tab-sync-design.md
│   ├── server-design.md
│   ├── persist-redis-design.md
│   └── testing-design.md
│
├── api/                    # Per-package API reference (consumer-focused)
│   ├── core/               # @stateloom/core — reactive kernel
│   │   └── README.md
│   ├── store/              # @stateloom/store — store paradigm
│   │   └── README.md
│   ├── atom/               # @stateloom/atom — atom paradigm
│   │   └── README.md
│   ├── proxy/              # @stateloom/proxy — proxy paradigm
│   │   └── README.md
│   ├── adapters/           # Framework adapters (React, Vue, Solid, Svelte, Angular)
│   │   └── README.md
│   └── middleware-ecosystem/ # DevTools, Persist, Sync, History, Telemetry, etc.
│       └── README.md
│
├── contributing/           # All contributor-facing docs
│   ├── README.md           # Contribution workflow, setup, PR process
│   ├── coding-guidelines.md
│   ├── testing-guidelines.md
│   ├── documentation-guidelines.md
│   └── monorepo-tooling.md
│
├── guide/                  # Framework adoption guides
│   └── getting-started.md
│
└── proposals/              # Original design proposals (archived reference)
    ├── stateloom-design-proposal.md
    ├── stateloom-project-structure.md
    └── monorepo-tooling.md
```

## Quick Links

| Document                                                               | Purpose                                     |
| ---------------------------------------------------------------------- | ------------------------------------------- |
| [Design Philosophy](./architecture/design-philosophy.md)               | Core principles and design decisions        |
| [Architecture Overview](./architecture/architecture-overview.md)       | Layered architecture with dependency graph  |
| [Layer Scoping](./architecture/layer-scoping.md)                       | What each layer owns and its boundaries     |
| [Coding Guidelines](./contributing/coding-guidelines.md)               | TypeScript standards, patterns, code review |
| [Testing Guidelines](./contributing/testing-guidelines.md)             | Coverage targets, test patterns, debugging  |
| [Documentation Guidelines](./contributing/documentation-guidelines.md) | Writing style, VitePress, Mermaid           |
| [Monorepo Tooling](./contributing/monorepo-tooling.md)                 | Build tools, CI/CD, dev environment         |
| [Contributing](./contributing/)                                        | Setup, workflow, PR process                 |

## For AI Agents

Claude and other AI agents should read the `CLAUDE.md` file at the repo root for skill definitions and required reading based on task type.
