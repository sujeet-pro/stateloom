# Monorepo Tooling Comparison Report

> For: StateLoom — a runtime-agnostic state management SDK  
> Layout: `/lib/*` (packages), `/apps/*` (examples), `/docs` (markdown → site), `/dev/*` (scripts/plugins)

---

## 1. Build Orchestrator / Task Runner

This is the most consequential choice — it defines how you run, cache, and CI your builds.

### Turborepo (Recommended ✅)

| Aspect                  | Details                                                                                         |
| ----------------------- | ----------------------------------------------------------------------------------------------- |
| **Philosophy**          | Thin layer on top of package manager workspaces. Zero lock-in.                                  |
| **Config**              | Single `turbo.json` — declare tasks and their dependency topology (`^build` = build deps first) |
| **Dependency graph**    | Reads `package.json` dependencies automatically — no manual graph config                        |
| **Affected detection**  | `turbo run test --filter=...[origin/main]` runs only changed packages + dependents              |
| **Caching**             | Local cache by default. Free remote cache via Vercel (or self-hosted)                           |
| **Filtering**           | `--filter=@stateloom/core` to target a single package; `--filter=./lib/*` for a group           |
| **Performance**         | Written in Rust. Cache restores in ~200ms vs 30s builds                                         |
| **Learning curve**      | Low — works with existing `package.json` scripts                                                |
| **Stars / Maintenance** | ~30k stars, maintained by Vercel, active development                                            |

**Tradeoffs**: No built-in code generators, no plugin system, no distributed task execution (matters at enterprise scale, not for an OSS SDK).

### Nx

| Aspect                  | Details                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------- |
| **Philosophy**          | Full-featured monorepo platform with plugins, generators, and a task runner                       |
| **Config**              | `nx.json` + optional `project.json` per package. More verbose                                     |
| **Dependency graph**    | Infers from `package.json` OR plugin-based project graph analysis                                 |
| **Affected detection**  | `nx affected --target=test` — uses git diff + dependency graph                                    |
| **Caching**             | Local + Nx Cloud (free tier). Supports distributed task execution                                 |
| **Filtering**           | `nx run @stateloom/core:build` or `nx run-many --projects=core,react`                             |
| **Performance**         | Rust core + JS plugins. Benchmarks show ~7x faster than Turbo on large repos (Nx's own benchmark) |
| **Learning curve**      | Medium-High — lots of concepts (executors, generators, project graph plugins)                     |
| **Stars / Maintenance** | ~25k stars, maintained by Nrwl/Nx team                                                            |

**Tradeoffs**: Heavier abstraction, more config surface. `nx release` is excellent for publishing but adds complexity. Changesets integration is still a workaround. Plugin system is powerful but adds concepts to learn.

### moon (moonrepo)

| Aspect             | Details                                                                 |
| ------------------ | ----------------------------------------------------------------------- |
| **Philosophy**     | Language-agnostic task runner with task inheritance and CI-first design |
| **Config**         | YAML-based config. Tasks defined once, inherited across projects        |
| **Performance**    | Written in Rust, very fast                                              |
| **Learning curve** | Medium — newer project, smaller community                               |

**Tradeoffs**: Smaller ecosystem, fewer examples in the wild. Great concept (task inheritance is elegant) but community/docs are still maturing.

### Verdict

**Go with Turborepo + pnpm workspaces.** For an OSS SDK monorepo with ~5-15 packages, Turbo gives you everything you need (caching, filtering, affected detection via `--filter`, dependency-aware task ordering) without the conceptual overhead of Nx. You stay close to the Node.js ecosystem conventions, and contributors won't need to learn a meta-framework.

---

## 2. Package Manager

### pnpm (Recommended ✅)

The clear choice for monorepos in 2025:

- **Workspaces**: Native support via `pnpm-workspace.yaml`
- **Performance**: Content-addressable store + symlinks = fastest installs, smallest `node_modules`
- **Strict dependency resolution**: Prevents phantom dependencies (packages can only use what they declare)
- **`workspace:*` protocol**: Internal packages reference each other cleanly
- **Widely adopted**: Used by Vue, Vite, TanStack, Turborepo itself

```yaml
# pnpm-workspace.yaml
packages:
  - 'lib/*'
  - 'apps/*'
  - 'docs'
  - 'dev/*'
```

---

## 3. Linting & Formatting

### Option A: Biome (Recommended ✅)

| Aspect         | Details                                                               |
| -------------- | --------------------------------------------------------------------- |
| **What it is** | Rust-based all-in-one linter + formatter (replaces ESLint + Prettier) |
| **Speed**      | 10-25x faster than ESLint + Prettier combined                         |
| **Config**     | Single `biome.json` at root                                           |
| **Coverage**   | JS, TS, JSX, TSX, JSON. ~97% Prettier compatible                      |
| **Migration**  | `biome migrate eslint --write` and `biome migrate prettier --write`   |

**Why for StateLoom**: Your packages are all JS/TS. One dependency, one config file, blazing fast in CI. Perfect for an open-source project where you want contributors to have zero config friction.

**Caveat**: Biome lacks some niche ESLint plugins (e.g., specific framework-level rules for React hooks — though this is improving). For a framework-agnostic core library this is not an issue. If you need a custom ESLint plugin for your own SDK (`/dev/eslint-plugin`), you'd still write that as an ESLint plugin since Biome doesn't support custom plugins yet (planned for 2.0).

### Option B: ESLint 9 (flat config) + Prettier

Better if you specifically want custom ESLint plugin authoring for consumers of your SDK. More config, more dependencies, but the ecosystem depth is unmatched.

### Hybrid approach

Use **Biome for formatting + linting** of your SDK source code, and author a separate **ESLint plugin** (`/dev/eslint-plugin`) for your consumers using the standard ESLint ecosystem. The plugin is a separate package — it doesn't need to be what your repo uses internally.

---

## 4. Testing

### Vitest (Recommended ✅)

The standard for modern TS/JS testing:

- Native ESM support, Vite-powered transform pipeline
- Compatible with Jest API (easy migration path for contributors)
- Workspace mode — single config at root, per-package configs for overrides
- Fast watch mode with HMR
- Built-in coverage via `@vitest/coverage-v8`

```ts
// vitest.workspace.ts at root
export default ['lib/*/vitest.config.ts', 'apps/*/vitest.config.ts'];
```

Turborepo runs `vitest run` per-package and caches results. On CI, `turbo run test --filter=...[origin/main]` only runs tests for changed packages + their dependents.

---

## 5. Publishing to npm

### Changesets (Recommended ✅)

The de facto standard for OSS monorepo publishing:

| Feature               | Details                                                                                   |
| --------------------- | ----------------------------------------------------------------------------------------- |
| **Workflow**          | Contributors add changeset files (markdown) describing their changes                      |
| **Versioning**        | `changeset version` bumps all affected packages based on semver intent + dependency graph |
| **Changelogs**        | Auto-generated per package from changeset descriptions                                    |
| **GitHub Action**     | Official `changesets/action` opens a "Version Packages" PR; merging it publishes to npm   |
| **Selective publish** | Only packages with changesets get published                                               |
| **Pre-releases**      | `changeset pre enter alpha` for alpha/beta/rc channels                                    |

Works perfectly with pnpm workspaces + Turborepo. Used by Radix, TanStack, Chakra UI, and hundreds of OSS projects.

**GitHub Actions workflow (simplified)**:

```yaml
# On push to main
- pnpm install
- pnpm turbo run build test lint
- changesets/action:
    version: pnpm changeset version
    publish: pnpm changeset publish
```

### Alternative: Nx Release

More integrated if you were using Nx — has a programmatic API and supports "version plans" (similar concept to changesets). But since you're not using Nx, Changesets is simpler.

---

## 6. Documentation Site

Your requirement: markdown files in `/docs`, built into a doc-style site, deployed to GitHub Pages.

### VitePress (Recommended ✅)

| Aspect          | Details                                                                     |
| --------------- | --------------------------------------------------------------------------- |
| **Stack**       | Vite + Vue 3 (you don't need to know Vue — just write markdown)             |
| **Performance** | Sub-second HMR, very fast static builds                                     |
| **Features**    | Sidebar nav, search, dark mode, code highlighting, frontmatter-based config |
| **Markdown**    | Standard markdown + Vue components if needed                                |
| **Deploy**      | Static output → GitHub Pages trivially                                      |
| **Ecosystem**   | Made by Vue team, very active. Used by Vite, Vue, Vitest, Pinia, Rollup     |

**Why VitePress over others**:

| Tool                  | Pros                                 | Cons for StateLoom                              |
| --------------------- | ------------------------------------ | ----------------------------------------------- |
| **VitePress**         | Fastest, simplest, markdown-first    | Vue-based (doesn't matter — you just write .md) |
| **Starlight (Astro)** | Framework-agnostic, Tailwind support | Heavier setup, still in beta, more moving parts |
| **Docusaurus**        | Most mature, MDX/React, versioning   | Slower builds, heavier bundle, React dependency |

VitePress is the lightest-weight option that still gives you everything: sidebar, search, theming, and fast builds. Since StateLoom is framework-agnostic, using VitePress for docs is fine — the docs framework doesn't need to match your library's framework support.

---

## 7. Commit Checks & CI

### Commit Linting

- **commitlint** + **Conventional Commits**: Enforce `feat:`, `fix:`, `chore:` prefixes
- **Husky**: Git hooks for pre-commit (lint-staged) and commit-msg (commitlint)
- **lint-staged**: Run Biome only on staged files

### CI (GitHub Actions)

```
PR opened / push to PR branch:
├── pnpm install (cached)
├── turbo run lint --filter=...[origin/main]
├── turbo run build --filter=...[origin/main]
├── turbo run test --filter=...[origin/main]
└── (optional) turbo run typecheck --filter=...[origin/main]

Push to main:
├── full build + test
├── changesets/action → version PR or publish to npm
└── build docs → deploy to GitHub Pages
```

The `--filter=...[origin/main]` syntax in Turborepo automatically:

1. Detects which packages changed (git diff)
2. Includes all packages that depend on changed packages
3. Runs tasks in topological order with caching

This gives you the "changed SDK + dependents" behavior you asked for, derived directly from `package.json` dependencies — no manual dependency graph config needed.

---

## 8. Proposed Repo Structure

```
stateloom/
├── .changeset/              # Changesets config + pending changesets
├── .github/
│   └── workflows/
│       ├── ci.yml           # PR checks (lint, build, test — filtered)
│       ├── release.yml      # Changesets publish on main
│       └── docs.yml         # Build & deploy docs to GH Pages
├── .husky/                  # Git hooks
├── lib/
│   ├── core/                # @stateloom/core (JS, no framework deps)
│   ├── react/               # @stateloom/react
│   ├── vue/                 # @stateloom/vue
│   ├── svelte/              # @stateloom/svelte
│   └── solid/               # @stateloom/solid
├── apps/
│   ├── example-react/       # Example app (private, not published)
│   └── example-vue/         # Example app (private, not published)
├── docs/                    # VitePress site (markdown content here)
│   ├── .vitepress/
│   │   └── config.ts
│   ├── guide/
│   │   ├── getting-started.md
│   │   └── core-concepts.md
│   └── api/
│       └── index.md
├── dev/
│   ├── eslint-plugin/       # Custom ESLint plugin for consumers
│   └── scripts/             # Repo management scripts
├── biome.json               # Root linting/formatting config
├── turbo.json               # Task pipeline config
├── pnpm-workspace.yaml      # Workspace definitions
├── vitest.workspace.ts      # Vitest workspace config
├── package.json             # Root scripts, devDependencies
└── tsconfig.base.json       # Shared TS config
```

---

## 9. Final Tool Stack Summary

| Concern                  | Tool                             | Why                                                    |
| ------------------------ | -------------------------------- | ------------------------------------------------------ |
| **Package Manager**      | pnpm                             | Fastest, strict deps, workspace protocol               |
| **Build Orchestrator**   | Turborepo                        | Lightweight, convention-based, great filtering/caching |
| **Linting + Formatting** | Biome                            | Single tool, Rust-fast, zero config sprawl             |
| **Testing**              | Vitest                           | Vite-powered, ESM-native, workspace mode               |
| **Publishing**           | Changesets + GitHub Actions      | OSS standard, semver-aware, auto changelogs            |
| **Docs Site**            | VitePress                        | Markdown-first, fast, batteries-included               |
| **Commit Checks**        | Husky + commitlint + lint-staged | Conventional commits enforced locally                  |
| **CI**                   | GitHub Actions                   | Native GH integration, free for OSS                    |

This stack is modern, minimal in config surface, and battle-tested in the OSS ecosystem. Each tool does one thing well, and they compose cleanly without fighting each other.
