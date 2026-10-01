# Documentation Guidelines

These standards govern all documentation for the StateLoom project — the Pagesmith documentation site, README files, inline code docs, and architectural documents.

## Documentation Site Stack

| Tool                      | Purpose                                                                      |
| ------------------------- | ---------------------------------------------------------------------------- |
| **Pagesmith docs preset** | Static-first site generator with search, SEO, feeds, and GitHub Pages output |
| **Diagramkit**            | Build-time themed SVG diagrams with incremental manifests                    |
| **Shiki**                 | Syntax highlighting with themed code blocks                                  |

### Pagesmith Configuration

```json5
// pagesmith.config.json5
{
  preset: 'docs',
  contentDir: './docs',
  basePath: '/stateloom',
  outDir: './docs/.vitepress/dist',
  origin: 'https://sujeet-pro.github.io',
}
```

### Diagrams: Build-Time Rendering

Diagram sources are rendered before the docs preset using the package-local `docs/diagramkit.config.json5`. The default output is themed light/dark SVG, and the manifest skips unchanged sources.

```bash
pnpm run diagrams:build
pnpm run docs:build
```

Keep sources beside their content, use accessible descriptions, and reference the generated themed assets from Markdown. Do not add browser-side Mermaid rendering to documentation pages.

### Code Highlighting (Shiki)

Pagesmith's Markdown pipeline provides syntax highlighting and supports the repository's code-block conventions. Keep examples executable in `examples/` and expose them through `examples/pagesmith.manifest.json` rather than copying generated pages into `docs/`.

**Line highlighting:**

````markdown
```typescript{3-5}
import { signal } from '@stateloom/core';

// These lines are highlighted
const count = signal(0);
count.set(5);

const other = signal('hello');
```
````

**Inline markers:**

````markdown
```typescript
const count = signal(0); // [!code highlight]
const added = signal(1); // [!code ++]
const removed = signal(2); // [!code --]
const focused = signal(3); // [!code focus]
const bad = signal(null); // [!code error]
const risky = signal(-1); // [!code warning]
```
````

**Line numbers and collapsible sections:**

````markdown
```typescript:line-numbers
// Shows line numbers
const count = signal(0);
```

```typescript:collapsed-lines=12
// Lines after 12 are collapsed by default
```
````

**Code groups with titles:**

````markdown
::: code-group

```bash [pnpm]
pnpm add @stateloom/core
```

```bash [npm]
npm install @stateloom/core
```

:::
````

---

## Writing Style

### Audience

**Primary**: Developers adopting StateLoom — ranging from intermediate to senior engineers. Unlike the reference blog (v4.sujeet.pro which targets principal engineers), documentation should be accessible to developers who are productive with JavaScript/TypeScript but may not have deep state management experience.

### Voice

- **Clear and direct**: No filler, no hedging
- **Show, don't tell**: Lead with code examples, follow with explanation
- **Progressive disclosure**: Simple usage first, advanced patterns later
- **Developer empathy**: Acknowledge the mental model the reader is coming from (Zustand, Jotai, Redux, etc.)

### Principles

1. **Code-first**: Every concept must have a runnable code example
2. **Consumer perspective**: Document what the developer needs to know, not internal implementation details
3. **Zero-to-productive**: A developer should be productive within 5 minutes of reading Getting Started
4. **Migration-friendly**: For each paradigm, show the equivalent in the library developers are migrating from
5. **Copy-pasteable**: Examples should work when copied directly into a project

---

## Mermaid Diagram Standards

Use Mermaid for all diagrams in documentation. Diagrams should clarify architecture, data flow, and relationships.

### When to Use Diagrams

| Diagram Type                        | When                                                           |
| ----------------------------------- | -------------------------------------------------------------- |
| **Flowchart** (`graph`/`flowchart`) | Data flow, decision trees, pipelines                           |
| **Sequence diagram**                | Temporal interactions (reactive notification flow)             |
| **Class diagram**                   | Interface relationships, type hierarchies                      |
| **State diagram**                   | Lifecycle states (signal dirty/clean, store mounted/unmounted) |

### Diagram Guidelines

- Every diagram must have a purpose — don't diagram trivial concepts
- Keep diagrams focused: 5–15 nodes maximum
- Use descriptive labels, not abbreviations
- Prefer left-to-right (`LR`) or top-to-bottom (`TB`) orientation
- Use subgraphs to group related concepts
- Match color coding to layer (blue = core, purple = paradigms, green = adapters)

### Examples

**Architecture diagram:**

```mermaid
graph TB
    subgraph Core["@stateloom/core"]
        signal --> computed
        computed --> effect
    end

    subgraph Paradigms
        store["@stateloom/store"]
        atom["@stateloom/atom"]
    end

    Core --> Paradigms
```

**Sequence diagram:**

```mermaid
sequenceDiagram
    participant App as Application
    participant S as signal
    participant C as computed
    participant E as effect

    App->>S: set(newValue)
    S->>C: push: mark DIRTY
    S->>E: push: schedule
    E->>C: pull: get()
    C->>C: recompute
    C->>E: return value
    E->>E: execute
```

---

## Site Structure

The documentation site has four top-level sections, accessible from the navigation bar:

| Section          | Path Prefix      | Purpose                                                                           |
| ---------------- | ---------------- | --------------------------------------------------------------------------------- |
| **Guide**        | `/guide/`        | Framework adoption guides — getting started, per-framework setup, sample projects |
| **API**          | `/api/`          | Per-package API reference — one page per `@stateloom/*` package                   |
| **Architecture** | `/architecture/` | Design docs — high-level design (HLD) + per-package low-level design (LLD)        |
| **Contributing** | `/contributing/` | Contribution workflow, setup, PR process                                          |

### File Naming

- Use `README.md` for directory pages — the Pagesmith preset maps them to index routes, and GitHub renders them natively
- Guide pages use descriptive slugs: `getting-started.md`, `react-vite.md`, `nextjs.md`
- Architecture LLD pages use `<package>-design.md`: `core-design.md`, `store-design.md`

### Guide Section

The Guide section contains framework adoption guides — not core concept explanations. Core concepts belong in the API reference for `@stateloom/core`. Each guide walks a developer through integrating StateLoom into a specific framework or environment.

### API Section

One page per package in `docs/api/<package>/README.md`. Covers installation, API reference, patterns, and internals.

### Architecture Section

Split into two subsections:

- **High-Level Design**: Overall design philosophy, architecture overview, layer scoping (shared across all packages)
- **Package Design (LLD)**: Per-package internals — algorithm details, data structures, scheduling strategies, design rationale

---

## Document Structure

### Package API Reference (`docs/api/<package>/README.md`) — Mandatory

Every `@stateloom/*` package **must** have comprehensive documentation in `docs/api/<package>/README.md`. Documentation must be created alongside code and updated whenever the code changes.

Each package page follows this structure — every section is required unless marked optional:

1. **Title and one-line description** — what this package is
2. **Install command** — with code-group for pnpm/npm/yarn
3. **Size** (gzipped) — bundle size budget
4. **Overview diagram** (Mermaid) — visual map of the package's API surface
5. **Quick Start** — minimal complete example that demonstrates the core value (< 15 lines)
6. **Guide** — step-by-step walkthrough of all features with progressive complexity
7. **API Reference** — every exported function, interface, type, and constant, each with:
   - Full type signature
   - Description of what it does and why you'd use it
   - Parameter table (name, type, description, default)
   - Return value description
   - At least one code example
   - Key behaviors as bullet list (equality, scheduling, cleanup, error handling)
   - Links to related APIs (`see also`)
8. **Patterns** — common usage patterns with complete examples (derived state, async, cleanup, composition)
9. **How It Works** — explanation of internals for contributors (algorithm, data structures, scheduling)
10. **TypeScript** — type inference examples using `expectTypeOf`-style assertions
11. **When to Use** — decision guidance, comparison with alternatives

#### API Reference Entry Template

Each API entry should follow this format:

````markdown
### `functionName<T>(param1: Type1, param2?: Type2): ReturnType`

One-line summary of what this function does.

**Parameters:**

| Parameter | Type                 | Description                  | Default     |
| --------- | -------------------- | ---------------------------- | ----------- |
| `param1`  | `Type1`              | What this parameter controls | —           |
| `param2`  | `Type2 \| undefined` | Optional configuration       | `undefined` |

**Returns:** `ReturnType` — description of the return value.

```typescript
import { functionName } from '@stateloom/package';

// Basic usage
const result = functionName(value);
```

**Key behaviors:**

- Behavior 1 — when and why this matters
- Behavior 2 — edge case handling
- Behavior 3 — interaction with batch/scope

**See also:** [`relatedFunction()`](#relatedfunction)
````

#### Guide Section Template

The Guide section walks through features progressively:

```markdown
## Guide

### Basic Usage

Start with the simplest use case. Show what the package does in < 10 lines.

### Feature A

Explain the first concept. Code example first, then explanation.

### Feature B

Build on Feature A. Each section should be self-contained but build on prior sections.

### Advanced: Feature C

More complex patterns. Clearly label advanced topics.
```

### Architecture Documents

1. **Title**
2. **Overview diagram**
3. **Sections** with clear scope boundaries
4. **Decision tables** (when to use what)
5. **Mermaid diagrams** for complex relationships

### Framework Guide Page (`docs/guide/<framework>.md`)

Framework guide pages walk developers through integrating StateLoom into a specific framework:

1. **Title** — framework name (e.g., "React + Vite")
2. **Description** (1–2 sentences) — what this guide covers
3. **Prerequisites** — what the developer needs installed
4. **Project Setup** — scaffold command, install StateLoom packages
5. **Basic Integration** — minimal working example with the framework
6. **Patterns** — common patterns specific to this framework (hooks, composables, stores, etc.)
7. **SSR / Build Notes** — framework-specific gotchas (if applicable)
8. **Next Steps** — links to API reference and other guides

### Package Design (LLD) Page (`docs/architecture/<package>-design.md`)

Per-package low-level design documents for contributors and maintainers:

1. **Title** — package name + "Design" (e.g., "Core Design")
2. **Overview** — what this document covers and why
3. **Data Structures** — key internal types, graphs, maps
4. **Algorithm** — step-by-step description of core algorithms (scheduling, diffing, etc.)
5. **Design Decisions** — rationale for key choices with alternatives considered
6. **Mermaid Diagrams** — internal data flow, state transitions
7. **Performance Considerations** — memory, CPU, GC pressure tradeoffs

---

## Markdown Conventions

### Headings

- One H1 per document
- Hierarchical: H2 → H3 → H4 (no skipping levels)
- Headings should be descriptive, not clever

### Code Blocks

- Always specify language: ` ```typescript `, ` ```bash `, ` ```jsonc `
- Use `title` for file paths: ` ```typescript title="packages/core/src/signal.ts" `
- Keep examples minimal — show only what matters
- Use inline code for function names, types, and package names: `` `signal()` ``, `` `StoreApi<T>` ``

### Tables

Use tables for comparison and decision matrices:

```markdown
| Feature      | Store    | Atom        | Proxy    |
| ------------ | -------- | ----------- | -------- |
| Mental model | Object   | Composition | Mutation |
| TypeScript   | Inferred | Inferred    | Inferred |
| Middleware   | Yes      | No          | No       |
```

### Links

- Use relative links within docs: `[Design Philosophy](../architecture/design-philosophy.md)`
- Use full package names in text: `@stateloom/core`, not "core"
- Link to specific sections: `[SSR Support](#ssr-support)`

### Admonitions

Pagesmith supports GitHub-style alert containers:

```markdown
::: tip
Use `batch()` to coalesce multiple signal writes into a single notification.
:::

::: warning
Calling `set()` outside a scope during SSR will trigger a development warning.
:::

::: danger
Never share a scope between requests in a serverless environment.
:::
```

---

## Documentation Maintenance

### When to Update Docs — MANDATORY

Documentation updates are **not optional**. They must accompany every code change:

| Code Change                    | Required Doc Update                                       |
| ------------------------------ | --------------------------------------------------------- |
| **New package**                | Create `docs/api/<package>/README.md` with full structure |
| **New exported function/type** | Add API Reference entry + update Guide if needed          |
| **Changed behavior**           | Update Key behaviors, examples, and Guide sections        |
| **New pattern**                | Add to Patterns section                                   |
| **Changed types**              | Update TypeScript section and API signatures              |
| **Breaking change**            | Update migration guide, highlight in changelog            |
| **Bug fix**                    | Update docs if the documented behavior was wrong          |

### Review Checklist

- [ ] Code examples compile and run correctly
- [ ] Every exported function/type has an API Reference entry
- [ ] API Reference entries have: signature, description, parameter table, return value, example, key behaviors
- [ ] Guide section walks through all features progressively
- [ ] Mermaid diagrams render without errors
- [ ] Links are valid (no broken internal links)
- [ ] Consistent terminology (use the same term for the same concept everywhere)
- [ ] Package names use full scope: `@stateloom/core`, not `core`
- [ ] Install commands are correct
- [ ] TypeScript examples use strict mode patterns
