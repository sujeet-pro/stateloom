# StateLoom — Monorepo Project Structure Proposal

This document proposes the monorepo setup, tooling decisions, dev environment, and project structure for the `@stateloom` SDK. It is written for a **solo contributor** workflow, with a preference for **Vite-based tooling** and **strict TypeScript** throughout.

---

## 1. Monorepo Tool Comparison

Four viable options for managing a TypeScript monorepo of this scale (~15–20 packages + example apps):

### Comparison Matrix

| Criteria                   | **Turborepo**                | **Nx**                             | **pnpm Workspaces (bare)**        | **moon**                           |
| -------------------------- | ---------------------------- | ---------------------------------- | --------------------------------- | ---------------------------------- |
| Learning curve             | Low                          | High                               | Minimal                           | Medium                             |
| Config overhead            | 1 file (`turbo.json`)        | `nx.json` + `project.json` per pkg | None (just `pnpm-workspace.yaml`) | `moon.yml` + `project.yml` per pkg |
| Task caching               | ✅ Local + Remote (Vercel)   | ✅ Local + Remote (Nx Cloud)       | ❌ None                           | ✅ Local + Remote                  |
| Task orchestration         | ✅ Dependency-aware parallel | ✅ Advanced graph + affected       | ❌ Manual scripting               | ✅ Dependency-aware                |
| Watch mode                 | ✅ `turbo watch` (v2+)       | ✅ Built-in                        | ❌ Manual                         | ✅ Built-in                        |
| Affected/changed detection | ✅ Via `--filter`            | ✅ Best-in-class (`nx affected`)   | ❌ Manual                         | ✅ Built-in                        |
| Code generation            | ❌ None                      | ✅ Generators + plugins            | ❌ None                           | ❌ None                            |
| Framework opinions         | None                         | Heavy (Angular-rooted plugins)     | None                              | None                               |
| Ideal team size            | Solo → Large                 | Medium → Enterprise                | Solo → Small                      | Solo → Medium                      |
| Maintenance burden         | Very low                     | Medium (plugin updates, config)    | Lowest (but manual wiring)        | Low                                |
| Vite compatibility         | ✅ Native                    | ✅ Via plugin (`@nx/vite`)         | ✅ Native                         | ✅ Native                          |
| TypeScript project refs    | Works alongside              | Managed by Nx                      | Manual setup                      | Managed by moon                    |

### Recommendation: **Turborepo + pnpm Workspaces**

For a solo contributor, the decision comes down to **Turborepo** vs **bare pnpm workspaces**:

- **Bare pnpm** is the lowest overhead, but you lose task caching and dependency-aware orchestration. As the package count grows to 15+, running `pnpm -r build` rebuilds everything — wasting minutes on unchanged packages.
- **Nx** is overkill for a solo project. The plugin ecosystem, generators, and advanced graph features add configuration burden without proportional benefit at this scale.
- **moon** is promising but has a smaller ecosystem and Rust-based toolchain that adds friction.
- **Turborepo** gives you the exact right level: one `turbo.json` file, automatic task caching (skip unchanged builds), parallel execution with dependency ordering, and zero framework opinions. It layers on top of pnpm workspaces — you can eject to bare pnpm anytime by removing `turbo.json`.

The caching alone justifies Turborepo: after the first build, `turbo run build` completes in <1s for unchanged packages. For a 15+ package monorepo, this saves significant iteration time.

---

## 2. Package Manager: pnpm

| Criteria                     | pnpm                                     | npm                   | yarn (v4)              |
| ---------------------------- | ---------------------------------------- | --------------------- | ---------------------- |
| Disk efficiency              | ✅ Content-addressable store, hard links | ❌ Copies per project | ✅ PnP or node_modules |
| Strict dependency resolution | ✅ Isolated `node_modules`               | ❌ Flat hoisting      | Configurable           |
| Workspace protocol           | `workspace:^` → auto-resolves on publish | ❌                    | `workspace:^`          |
| Speed                        | Fastest                                  | Slowest               | Fast                   |
| Monorepo support             | First-class                              | Basic                 | Good                   |
| Changeset compatibility      | ✅                                       | ✅                    | ✅                     |

**pnpm** is the clear choice — strict isolation prevents phantom dependency issues across 15+ packages, and the `workspace:^` protocol ensures inter-package references resolve correctly during both development and publishing.

---

## 3. Tooling Stack

### Build: tsup (Vite/esbuild ecosystem)

**tsup** is the recommended bundler for library packages. It's powered by esbuild (same engine as Vite), generates ESM + CJS dual outputs, and produces `.d.ts` declarations — all from a minimal config:

```typescript
// packages/core/tsup.config.ts
import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  minify: false, // consumers handle minification
  outDir: 'dist',
});
```

**Why tsup over raw Vite library mode:** tsup generates `.d.ts` files natively (via `rollup-plugin-dts` internally) and handles CJS/ESM dual output with proper `package.json` `exports` field generation. Vite library mode requires `vite-plugin-dts` and more configuration for the same result.

**Example apps** use **Vite** directly (React via `@vitejs/plugin-react`, Vue via `@vitejs/plugin-vue`, etc.) since they're applications, not libraries.

### Test: Vitest

Vitest is the natural choice — it shares Vite's config, transform pipeline, and supports workspaces natively:

```typescript
// vitest.workspace.ts (root)
export default ['packages/*/vitest.config.ts', 'examples/*/vitest.config.ts'];
```

### Lint & Format

| Tool                        | Purpose           | Config                                             |
| --------------------------- | ----------------- | -------------------------------------------------- |
| **ESLint v9** (flat config) | Linting           | `eslint.config.ts` at root, shared across packages |
| **Prettier**                | Formatting        | `.prettierrc` at root                              |
| **typescript-eslint**       | TS-specific rules | Included in ESLint config                          |

Shared config lives at the root — packages inherit via flat config resolution. No per-package ESLint config needed.

### TypeScript: Strict Mode + Project References

A single `tsconfig.base.json` at the root defines strict settings. Each package extends it:

```jsonc
// tsconfig.base.json
{
  "compilerOptions": {
    "strict": true,
    "exactOptionalPropertyTypes": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noPropertyAccessFromIndexSignature": true,
    "forceConsistentCasingInFileNames": true,
    "verbatimModuleSyntax": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "isolatedModules": true,
    "skipLibCheck": true,
    "lib": ["ES2022"],
  },
}
```

```jsonc
// packages/core/tsconfig.json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src",
  },
  "include": ["src"],
  "references": [], // add inter-package refs as needed
}
```

### Versioning & Publishing: Changesets

Changesets handles coordinated versioning across scoped packages. The workflow:

1. `pnpm changeset` — describe what changed (auto-detects affected packages)
2. `pnpm changeset version` — bumps versions, updates CHANGELOGs
3. `pnpm changeset publish` — publishes to npm under `@stateloom` org

For a solo workflow, a simple GitHub Action runs version + publish on merge to `main`.

### Git Hooks: simple-git-hooks + lint-staged

Lightweight alternative to Husky — single config in `package.json`:

```jsonc
{
  "simple-git-hooks": {
    "pre-commit": "pnpm lint-staged",
  },
  "lint-staged": {
    "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
    "*.{json,md,yml}": ["prettier --write"],
  },
}
```

---

## 4. Complete Project Structure

```
stateloom/
│
├── .github/
│   └── workflows/
│       ├── ci.yml                    # lint + test + build on PRs
│       ├── release.yml               # changeset publish on main merge
│       └── size-check.yml            # bundle size tracking per PR
│
├── packages/
│   │
│   │  ── Core ──────────────────────
│   ├── core/                         # @stateloom/core
│   │   ├── src/
│   │   │   ├── signal.ts             # signal(), computed(), effect()
│   │   │   ├── batch.ts              # batch() — coalesced updates
│   │   │   ├── scope.ts              # createScope(), runInScope(), serializeScope()
│   │   │   ├── graph.ts              # dependency graph (doubly-linked nodes)
│   │   │   ├── equality.ts           # Object.is + custom comparators
│   │   │   ├── types.ts              # Signal<T>, ReadonlySignal<T>, Subscribable<T>
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   │   ├── signal.test.ts
│   │   │   ├── computed.test.ts
│   │   │   ├── effect.test.ts
│   │   │   ├── batch.test.ts
│   │   │   ├── scope.test.ts
│   │   │   └── graph.test.ts
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts
│   │   ├── vitest.config.ts
│   │   ├── package.json
│   │   └── README.md
│   │
│   │  ── Paradigms ─────────────────
│   ├── store/                        # @stateloom/store
│   │   ├── src/
│   │   │   ├── create-store.ts       # createStore(creator, options)
│   │   │   ├── middleware.ts          # middleware pipeline composition
│   │   │   ├── types.ts              # StoreApi<T>, StateCreator<T>, SetFn, GetFn
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts
│   │   ├── vitest.config.ts
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── atom/                         # @stateloom/atom
│   │   ├── src/
│   │   │   ├── atom.ts               # atom(initialValue), derived atoms
│   │   │   ├── atom-scope.ts         # WeakMap-based scope for atom values
│   │   │   ├── async-atom.ts         # async atom with Suspense support
│   │   │   ├── types.ts              # Atom<T>, WritableAtom<T>, ReadonlyAtom<T>
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts
│   │   ├── vitest.config.ts
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── proxy/                        # @stateloom/proxy
│   │   ├── src/
│   │   │   ├── observable.ts         # observable() — Proxy-based tracking
│   │   │   ├── snapshot.ts           # snapshot() — immutable structural sharing
│   │   │   ├── observe.ts            # observe() — auto-tracking effect
│   │   │   ├── ref.ts                # ref() — opt-out from proxying
│   │   │   ├── types.ts
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts
│   │   ├── vitest.config.ts
│   │   ├── package.json
│   │   └── README.md
│   │
│   │  ── Framework Adapters ────────
│   ├── react/                        # @stateloom/react
│   │   ├── src/
│   │   │   ├── use-signal.ts         # useSignal() — useSyncExternalStore bridge
│   │   │   ├── use-store.ts          # useStore(store, selector)
│   │   │   ├── use-atom.ts           # useAtom(), useAtomValue(), useSetAtom()
│   │   │   ├── use-snapshot.ts       # useSnapshot(proxy) — Valtio-style
│   │   │   ├── scope-provider.tsx    # ScopeProvider — SSR context
│   │   │   ├── types.ts
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts
│   │   ├── vitest.config.ts
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── vue/                          # @stateloom/vue
│   │   ├── src/
│   │   │   ├── use-signal.ts         # useSignal() — shallowRef bridge
│   │   │   ├── use-store.ts
│   │   │   ├── plugin.ts             # Vue plugin for scope injection
│   │   │   ├── types.ts
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts
│   │   ├── vitest.config.ts
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── solid/                        # @stateloom/solid
│   │   ├── src/
│   │   │   ├── use-signal.ts
│   │   │   ├── use-store.ts
│   │   │   ├── types.ts
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts
│   │   ├── vitest.config.ts
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── svelte/                       # @stateloom/svelte
│   │   ├── src/
│   │   │   ├── store-contract.ts     # Svelte store contract adapter
│   │   │   ├── types.ts
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts
│   │   ├── vitest.config.ts
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── angular/                      # @stateloom/angular
│   │   ├── src/
│   │   │   ├── stateloom.service.ts  # Injectable service with toObservable()
│   │   │   ├── types.ts
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts
│   │   ├── vitest.config.ts
│   │   ├── package.json
│   │   └── README.md
│   │
│   │  ── Ecosystem / Middleware ─────
│   ├── devtools/                     # @stateloom/devtools
│   │   ├── src/
│   │   │   ├── redux-devtools.ts     # Redux DevTools Extension bridge
│   │   │   ├── inspector.ts          # Custom inspector API
│   │   │   ├── time-travel.ts        # Action log + replay
│   │   │   ├── types.ts
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts
│   │   ├── vitest.config.ts
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── persist/                      # @stateloom/persist
│   │   ├── src/
│   │   │   ├── middleware.ts         # persist() middleware
│   │   │   ├── storage/
│   │   │   │   ├── local-storage.ts
│   │   │   │   ├── session-storage.ts
│   │   │   │   ├── cookie-storage.ts
│   │   │   │   ├── indexed-db.ts
│   │   │   │   └── memory.ts
│   │   │   ├── migration.ts          # version + migrate pipeline
│   │   │   ├── types.ts              # StorageAdapter interface
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts
│   │   ├── vitest.config.ts
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── persist-redis/                # @stateloom/persist-redis
│   │   ├── src/
│   │   │   ├── redis-backend.ts      # HTTP + TCP Redis adapters
│   │   │   ├── types.ts
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts
│   │   ├── vitest.config.ts
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── tab-sync/                     # @stateloom/tab-sync
│   │   ├── src/
│   │   │   ├── broadcast.ts          # BroadcastChannel middleware
│   │   │   ├── types.ts
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts
│   │   ├── vitest.config.ts
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── history/                      # @stateloom/history
│   │   ├── src/
│   │   │   ├── snapshot-history.ts   # Snapshot-based undo/redo
│   │   │   ├── command-history.ts    # Command pattern undo/redo
│   │   │   ├── types.ts
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts
│   │   ├── vitest.config.ts
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── immer/                        # @stateloom/immer
│   │   ├── src/
│   │   │   ├── immer-middleware.ts    # Immer integration for mutable set()
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts
│   │   ├── vitest.config.ts
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── telemetry/                    # @stateloom/telemetry
│   │   ├── src/
│   │   │   ├── telemetry-middleware.ts
│   │   │   ├── types.ts
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts
│   │   ├── vitest.config.ts
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── server/                       # @stateloom/server
│   │   ├── src/
│   │   │   ├── server-scope.ts       # createServerScope() — TTL, LRU
│   │   │   ├── types.ts
│   │   │   └── index.ts
│   │   ├── __tests__/
│   │   ├── tsconfig.json
│   │   ├── tsup.config.ts
│   │   ├── vitest.config.ts
│   │   ├── package.json
│   │   └── README.md
│   │
│   └── testing/                      # @stateloom/testing
│       ├── src/
│       │   ├── test-scope.ts         # createTestScope(), TestScopeProvider
│       │   ├── mock-store.ts         # mockStore() helper
│       │   ├── types.ts
│       │   └── index.ts
│       ├── __tests__/
│       ├── tsconfig.json
│       ├── tsup.config.ts
│       ├── vitest.config.ts
│       ├── package.json
│       └── README.md
│
├── examples/
│   │
│   ├── react-nextjs-pages/           # Next.js Pages Router example
│   │   ├── src/
│   │   │   ├── pages/
│   │   │   │   ├── _app.tsx
│   │   │   │   └── index.tsx         # getServerSideProps + ScopeProvider
│   │   │   ├── stores/
│   │   │   │   └── counter.ts
│   │   │   └── components/
│   │   │       └── Counter.tsx
│   │   ├── next.config.js
│   │   ├── tsconfig.json
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── react-nextjs-app/             # Next.js App Router example
│   │   ├── src/
│   │   │   └── app/
│   │   │       ├── layout.tsx        # RSC → ScopeProvider
│   │   │       ├── page.tsx
│   │   │       └── providers.tsx     # 'use client' ScopeProvider
│   │   ├── next.config.js
│   │   ├── tsconfig.json
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── react-vite/                   # React + Vite SPA example
│   │   ├── src/
│   │   │   ├── App.tsx
│   │   │   ├── main.tsx
│   │   │   ├── stores/
│   │   │   │   ├── counter-store.ts  # Store paradigm demo
│   │   │   │   ├── theme-atom.ts     # Atom paradigm demo
│   │   │   │   └── todo-proxy.ts     # Proxy paradigm demo
│   │   │   └── components/
│   │   │       ├── StoreDemo.tsx
│   │   │       ├── AtomDemo.tsx
│   │   │       └── ProxyDemo.tsx
│   │   ├── index.html
│   │   ├── vite.config.ts
│   │   ├── tsconfig.json
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── react-vite-middleware/         # Middleware showcase (devtools, persist, sync, history)
│   │   ├── src/
│   │   │   ├── App.tsx
│   │   │   ├── stores/
│   │   │   │   ├── persisted-store.ts
│   │   │   │   ├── synced-store.ts    # BroadcastChannel demo
│   │   │   │   └── history-store.ts   # Undo/redo demo
│   │   │   └── components/
│   │   ├── vite.config.ts
│   │   ├── tsconfig.json
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── vue-vite/                     # Vue 3 + Vite example
│   │   ├── src/
│   │   │   ├── App.vue
│   │   │   ├── main.ts
│   │   │   ├── stores/
│   │   │   └── components/
│   │   ├── vite.config.ts
│   │   ├── tsconfig.json
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── solid-vite/                   # SolidJS + Vite example
│   │   ├── src/
│   │   ├── vite.config.ts
│   │   ├── tsconfig.json
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── svelte-vite/                  # Svelte + Vite example
│   │   ├── src/
│   │   ├── vite.config.ts
│   │   ├── tsconfig.json
│   │   ├── package.json
│   │   └── README.md
│   │
│   ├── vanilla-ts/                   # Vanilla TypeScript (no framework)
│   │   ├── src/
│   │   │   └── main.ts              # Pure core API demo
│   │   ├── vite.config.ts
│   │   ├── tsconfig.json
│   │   ├── package.json
│   │   └── README.md
│   │
│   └── node-server/                  # Node.js server-side usage
│       ├── src/
│       │   ├── server.ts             # Express + server scope demo
│       │   └── stores/
│       ├── tsconfig.json
│       ├── package.json
│       └── README.md
│
├── docs/                             # Documentation site (future)
│   └── README.md
│
├── scripts/
│   ├── build-all.ts                  # Custom build orchestration (if needed)
│   ├── check-bundle-size.ts          # Bundle size tracking script
│   └── new-package.ts                # Scaffold a new @stateloom/* package
│
│  ── Root Config ───────────────────
├── package.json                      # Root: scripts, devDeps, simple-git-hooks, lint-staged
├── pnpm-workspace.yaml               # Workspace definition
├── turbo.json                        # Turborepo task config
├── tsconfig.base.json                # Shared strict TS config
├── vitest.workspace.ts               # Vitest workspace config
├── eslint.config.ts                  # ESLint v9 flat config (shared)
├── .prettierrc                       # Prettier config
├── .changeset/
│   └── config.json                   # Changesets config for @stateloom scope
├── .npmrc                            # pnpm settings (strict-peer-dependencies, etc.)
├── .gitignore
├── .nvmrc                            # Node version pin
├── LICENSE
└── README.md
```

---

## 5. Key Configuration Files

### `pnpm-workspace.yaml`

```yaml
packages:
  - 'packages/*'
  - 'examples/*'
```

### `turbo.json`

```jsonc
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "inputs": ["src/**", "tsconfig.json", "tsup.config.ts"],
      "outputs": ["dist/**"],
    },
    "test": {
      "dependsOn": ["build"],
      "inputs": ["src/**", "__tests__/**", "vitest.config.ts"],
    },
    "test:watch": {
      "cache": false,
      "persistent": true,
    },
    "lint": {
      "inputs": ["src/**", "eslint.config.ts"],
    },
    "typecheck": {
      "dependsOn": ["^build"],
      "inputs": ["src/**", "tsconfig.json"],
    },
    "dev": {
      "cache": false,
      "persistent": true,
      "dependsOn": ["^build"],
    },
    "clean": {
      "cache": false,
    },
  },
}
```

### Root `package.json` (scripts)

```jsonc
{
  "name": "stateloom",
  "private": true,
  "scripts": {
    "build": "turbo run build",
    "test": "turbo run test",
    "test:watch": "turbo run test:watch",
    "lint": "turbo run lint",
    "lint:fix": "eslint --fix .",
    "typecheck": "turbo run typecheck",
    "format": "prettier --write .",
    "clean": "turbo run clean && rm -rf node_modules",
    "changeset": "changeset",
    "version-packages": "changeset version",
    "release": "turbo run build && changeset publish",
    "dev:react-vite": "turbo run dev --filter=react-vite-example",
    "dev:next-app": "turbo run dev --filter=react-nextjs-app-example",
    "new-package": "tsx scripts/new-package.ts",
    "size": "tsx scripts/check-bundle-size.ts",
  },
  "devDependencies": {
    "@changesets/cli": "^2.27.0",
    "@typescript-eslint/eslint-plugin": "^8.0.0",
    "@typescript-eslint/parser": "^8.0.0",
    "eslint": "^9.0.0",
    "lint-staged": "^15.0.0",
    "prettier": "^3.0.0",
    "simple-git-hooks": "^2.11.0",
    "tsup": "^8.0.0",
    "tsx": "^4.0.0",
    "turbo": "^2.0.0",
    "typescript": "^5.7.0",
    "vitest": "^3.0.0",
  },
  "packageManager": "pnpm@9.15.0",
  "engines": {
    "node": ">=20.0.0",
  },
  "simple-git-hooks": {
    "pre-commit": "pnpm lint-staged",
  },
  "lint-staged": {
    "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
    "*.{json,md,yml,yaml}": ["prettier --write"],
  },
}
```

### Example package `package.json` (`@stateloom/core`)

```jsonc
{
  "name": "@stateloom/core",
  "version": "0.0.1",
  "description": "Reactive kernel for StateLoom — signal-based state management",
  "type": "module",
  "sideEffects": false,
  "exports": {
    ".": {
      "import": {
        "types": "./dist/index.d.mts",
        "default": "./dist/index.mjs",
      },
      "require": {
        "types": "./dist/index.d.cts",
        "default": "./dist/index.cjs",
      },
    },
  },
  "main": "./dist/index.cjs",
  "module": "./dist/index.mjs",
  "types": "./dist/index.d.mts",
  "files": ["dist", "README.md"],
  "scripts": {
    "build": "tsup",
    "test": "vitest run",
    "test:watch": "vitest watch",
    "typecheck": "tsc --noEmit",
    "lint": "eslint src/",
    "clean": "rm -rf dist",
  },
  "keywords": ["state", "signal", "reactive", "store"],
  "license": "MIT",
  "repository": {
    "type": "git",
    "url": "https://github.com/stateloom/stateloom",
    "directory": "packages/core",
  },
  "publishConfig": {
    "access": "public",
  },
}
```

### `.changeset/config.json`

```jsonc
{
  "$schema": "https://unpkg.com/@changesets/config@3.0.0/schema.json",
  "changelog": "@changesets/cli/changelog",
  "commit": false,
  "fixed": [],
  "linked": [["@stateloom/*"]],
  "access": "public",
  "baseBranch": "main",
  "updateInternalDependencies": "patch",
  "ignore": [
    "react-vite-example",
    "react-nextjs-pages-example",
    "react-nextjs-app-example",
    "react-vite-middleware-example",
    "vue-vite-example",
    "solid-vite-example",
    "svelte-vite-example",
    "vanilla-ts-example",
    "node-server-example",
  ],
}
```

### `.npmrc`

```ini
strict-peer-dependencies=true
auto-install-peers=false
shamefully-hoist=false
```

### `.nvmrc`

```
20
```

---

## 6. Dev Tools & Environment

### Required CLI Tools

| Tool            | Purpose                                                    | Install                                                      |
| --------------- | ---------------------------------------------------------- | ------------------------------------------------------------ |
| **Node.js 20+** | Runtime                                                    | `nvm install 20`                                             |
| **pnpm 9+**     | Package manager                                            | `corepack enable && corepack prepare pnpm@latest --activate` |
| **Turbo**       | Task runner (installed as devDep, also available globally) | `pnpm add -g turbo` (optional)                               |

### VS Code Extensions (Recommended)

| Extension                                                    | Purpose                                   |
| ------------------------------------------------------------ | ----------------------------------------- |
| **ESLint** (`dbaeumer.vscode-eslint`)                        | Inline lint errors                        |
| **Prettier** (`esbenp.prettier-vscode`)                      | Format on save                            |
| **Vitest** (`vitest.explorer`)                               | Test runner integration, inline pass/fail |
| **TypeScript Importer** (`pmneo.tsimporter`)                 | Auto-import across workspace packages     |
| **Monorepo Workspace** (`nicolo-ribaudo.find-up-workspaces`) | Jump between packages                     |
| **Error Lens** (`usernamehw.errorlens`)                      | Inline TypeScript errors                  |
| **Pretty TypeScript Errors** (`yoavbls.pretty-ts-errors`)    | Readable TS error messages                |
| **Todo Tree** (`gruntfuggly.todo-tree`)                      | Track TODO/FIXME across packages          |
| **GitLens** (`eamodio.gitlens`)                              | Git blame, history per line               |
| **Turbo Console Log** (`chakrounanas.turbo-console-log`)     | Quick console.log insertion (dev only)    |

### VS Code Workspace Settings (`.vscode/settings.json`)

```jsonc
{
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit",
  },
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true,
  "eslint.workingDirectories": [{ "mode": "auto" }],
  "search.exclude": {
    "**/node_modules": true,
    "**/dist": true,
    "**/.turbo": true,
  },
  "files.exclude": {
    "**/.turbo": true,
  },
}
```

### Browser Extensions

| Extension          | Purpose                                               |
| ------------------ | ----------------------------------------------------- |
| **Redux DevTools** | Primary devtools for `@stateloom/devtools` middleware |
| **React DevTools** | Component tree inspection for React examples          |
| **Vue DevTools**   | Vue example debugging                                 |

### Additional Dev Utilities

| Tool                 | Purpose                                        | Usage                                   |
| -------------------- | ---------------------------------------------- | --------------------------------------- |
| **tsx**              | Run TypeScript scripts directly                | `tsx scripts/new-package.ts`            |
| **size-limit**       | Track bundle size per package                  | CI check on PRs, configured per package |
| **publint**          | Validate `package.json` exports before publish | `pnpm -r exec publint`                  |
| **arethetypeswrong** | Check `.d.ts` resolution correctness           | Pre-publish validation                  |
| **knip**             | Find unused exports, deps, files               | Periodic cleanup                        |

---

## 7. Development Workflow

### Initial Setup

```bash
git clone https://github.com/stateloom/stateloom.git
cd stateloom
corepack enable
pnpm install
pnpm build          # builds all packages in dependency order
pnpm test           # runs all tests
```

### Daily Development

```bash
# Work on core + see changes in React Vite example
pnpm turbo watch build --filter=@stateloom/core
# In another terminal:
pnpm dev:react-vite

# Run tests for a specific package
pnpm turbo run test --filter=@stateloom/core

# Typecheck everything
pnpm typecheck

# Lint everything
pnpm lint
```

### Adding a New Package

```bash
pnpm new-package    # interactive scaffold → packages/[name]/
# Generates: src/index.ts, package.json, tsconfig.json, tsup.config.ts, vitest.config.ts
```

### Release Flow

```bash
pnpm changeset                 # describe changes
pnpm version-packages          # bump versions + update CHANGELOGs
git add . && git commit -m "version packages"
git push                       # CI runs release workflow → npm publish
```

---

## 8. CI/CD Pipeline (GitHub Actions)

### `ci.yml` — On every PR

```yaml
name: CI
on: [pull_request]
jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: 'pnpm' }
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm build
      - run: pnpm test
```

### `release.yml` — On merge to main

```yaml
name: Release
on:
  push:
    branches: [main]
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: 'pnpm', registry-url: 'https://registry.npmjs.org' }
      - run: pnpm install --frozen-lockfile
      - run: pnpm build
      - run: pnpm test
      - uses: changesets/action@v1
        with:
          publish: pnpm release
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          NPM_TOKEN: ${{ secrets.NPM_TOKEN }}
```

### `size-check.yml` — Bundle size on PRs

```yaml
name: Size Check
on: [pull_request]
jobs:
  size:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: 'pnpm' }
      - run: pnpm install --frozen-lockfile
      - run: pnpm build
      - run: pnpm size # runs check-bundle-size.ts → reports core < 2KB gz
```

---

## 9. Build Order (Dependency Graph)

Turborepo resolves this automatically via `"dependsOn": ["^build"]`, but for reference:

```
Phase 1 (no deps):     @stateloom/core
Phase 2 (core):        @stateloom/store, @stateloom/atom, @stateloom/proxy
Phase 3 (core):        @stateloom/devtools, @stateloom/persist, @stateloom/tab-sync,
                        @stateloom/history, @stateloom/immer, @stateloom/telemetry,
                        @stateloom/server, @stateloom/testing
Phase 4 (paradigms):   @stateloom/react, @stateloom/vue, @stateloom/solid,
                        @stateloom/svelte, @stateloom/angular
Phase 5 (persist):     @stateloom/persist-redis
Phase 6 (all):         examples/*
```

Phases 2 and 3 run in parallel. Turborepo's caching means only changed packages and their dependents rebuild.

---

## Summary

| Decision            | Choice                               | Why                                           |
| ------------------- | ------------------------------------ | --------------------------------------------- |
| Monorepo tool       | **Turborepo + pnpm**                 | Minimal config, task caching, zero opinions   |
| Package manager     | **pnpm**                             | Strict isolation, workspace protocol, fastest |
| Bundler (libraries) | **tsup**                             | esbuild-powered, ESM+CJS+dts in one config    |
| Bundler (examples)  | **Vite**                             | Native framework plugins, fast HMR            |
| Test runner         | **Vitest**                           | Vite-native, workspace-aware                  |
| Linter              | **ESLint v9** flat config            | Single root config, typescript-eslint         |
| Formatter           | **Prettier**                         | Standard, no debates                          |
| TypeScript          | **Strict mode** + project references | Maximum type safety                           |
| Versioning          | **Changesets**                       | Coordinated multi-package releases            |
| Git hooks           | **simple-git-hooks** + lint-staged   | Lightweight, no Husky overhead                |
| CI                  | **GitHub Actions**                   | Lint → typecheck → build → test → size check  |
| Node version        | **20 LTS**                           | Stable, corepack support                      |
