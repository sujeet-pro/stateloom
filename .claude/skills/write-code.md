# Skill: /write-code

Implement new features, packages, or modules for the `@stateloom/*` SDK.

## When to Use

- Implementing a new package (e.g., `@stateloom/tab-sync`)
- Adding a new feature to an existing package
- Creating a new module within a package
- Command: `/write-code <description>`

## Required Reading (MUST read before starting)

### Always Read

1. `docs/contributing/coding-guidelines.md` — TypeScript standards, naming conventions, forbidden constructs
2. `docs/contributing/testing-guidelines.md` — Coverage targets, test patterns, running tests
3. `docs/architecture/layer-scoping.md` — Package boundaries, dependency rules, what each layer owns
4. `docs/architecture/architecture-overview.md` — Dependency graph, build order, key interfaces
5. `docs/contributing/monorepo-tooling.md` — tsup config, Vitest config, ESLint rules

### Read If Creating a New Package

6. `docs/contributing/monorepo-tooling.md` (package.json template section)
7. The relevant package README in `docs/api/` for API design reference

### Read If Modifying an Existing Package

6. The package's existing source code (all files in `src/`)
7. The package's existing tests (all files in `__tests__/`)
8. The package's README in `docs/api/`

## Workflow

### 1. Understand the scope

- Identify which package and layer this code belongs to
- Verify the feature fits within the package's scope (see layer-scoping.md)
- If the feature crosses package boundaries, plan the changes across packages

### 2. Read existing code

- Read all source files in the target package
- Read all test files in the target package
- Understand existing patterns, naming conventions, and internal APIs
- Check if similar functionality exists elsewhere in the monorepo

### 3. Plan the implementation

- Identify the public API surface (function signatures, types)
- Identify internal modules needed
- Plan the test strategy (what scenarios to cover)
- Consider bundle size impact

### 4. Write the code

Follow these mandatory rules:

#### TypeScript

- Use `strict` TypeScript — no `any`, no enums, no namespace
- Use `import type` for type-only imports
- Use named exports only (no default exports)
- Use `readonly` for properties that shouldn't be mutated
- Use `as const` objects instead of enums
- Use discriminated unions for variant types
- Prefer `unknown` over `any`, narrow with type guards
- Use `interface` for public API shapes, `type` for unions/intersections
- Use `satisfies` for option objects and config literals (validates without widening)
- Use `NoInfer<T>` to control which parameter drives inference in public APIs
- Use `const` type parameters (`<const T>`) for preserving literal types in factory functions
- Add `// SAFETY:` comments on every `as` type assertion — no bare assertions
- Avoid allocations in hot paths — no `new Object/Array/Map` in signal reads, computed evaluations, or notification loops

#### JSDoc (Mandatory)

- **Every exported function** must have JSDoc with: summary, `@param` (all params), `@returns`, `@example`
- **Every exported interface/type** must have JSDoc with: summary, `@typeParam`, method-level JSDoc
- **Internal functions** must have at least a one-line `/** summary */`
- Use `@remarks` for behavioral details (scheduling, equality, cleanup)
- Use `@see` to link related APIs
- JSDoc is the in-editor documentation — write it as if the developer will never read the docs site

#### Code Structure

- One file = one concern
- Functions should be small and focused
- Use early returns for guard clauses
- No deep nesting (max 3 levels)
- Descriptive variable names — code reads like prose
- Factory functions over classes when possible
- `#` prefix for private fields (ES private)
- No `console.log` in library code

#### Dependency Rules

- Never import from a higher layer
- Core packages must not import platform APIs (no `window`, `localStorage`, etc.)
- Framework adapters peer-depend on their framework
- All packages peer-depend on `@stateloom/core`

### 5. Write tests

**This step is NOT optional.** Every code change must include tests.

- Create test file(s) mirroring the source file structure
- Cover: happy path, edge cases, error conditions, type inference
- Target: 95%+ coverage (statements, branches, functions, lines)
- Test reactivity: subscriptions, batching, dependency tracking
- Test cleanup: memory leaks, unsubscribe behavior
- Test TypeScript types using `expectTypeOf`

### 6. Validate

Run these commands and fix any issues:

```bash
# In the package directory
pnpm turbo run typecheck --filter=@stateloom/<package>
pnpm turbo run lint --filter=@stateloom/<package>
pnpm turbo run test --filter=@stateloom/<package>
pnpm turbo run build --filter=@stateloom/<package>
```

If any command fails:

1. Fix the issue
2. Re-run the failing command
3. Continue only when all pass

### 7. Update documentation

- If public API changed: update the package README in `docs/api/`
- If a new pattern was introduced: add it to the Patterns section
- If types changed: update the TypeScript section

### 8. Cascading Impact Check

Identify all dependent packages that import from the changed package. For each dependent:

- Verify tests still pass: `pnpm turbo run test --filter=@stateloom/<dependent>`
- Verify docs are still accurate: check `docs/api/<dependent>/` for stale references
- Verify examples still build: check `examples/` for any apps using the changed package

## New Package Scaffold

When creating a new `@stateloom/*` package, create these files:

```
packages/<name>/
├── src/
│   ├── index.ts          # Public API re-exports
│   ├── <feature>.ts      # Implementation
│   └── types.ts          # Type definitions
├── __tests__/
│   └── <feature>.test.ts # Tests
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── vitest.config.ts
└── README.md
```

### package.json template

```jsonc
{
  "name": "@stateloom/<name>",
  "version": "0.0.1",
  "description": "<description>",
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
  "peerDependencies": {
    "@stateloom/core": "workspace:^",
  },
  "license": "MIT",
  "publishConfig": { "access": "public" },
}
```

## Output Checklist

- [ ] Code follows all TypeScript standards (no any, no enums, import type, named exports)
- [ ] Package boundaries respected (no upward imports, no cross-layer deps)
- [ ] Tests written with 95%+ coverage target
- [ ] `pnpm turbo run typecheck` passes
- [ ] `pnpm turbo run lint` passes
- [ ] `pnpm turbo run test` passes
- [ ] `pnpm turbo run build` passes
- [ ] Documentation updated if public API changed
- [ ] No `console.log` in library code
- [ ] `sideEffects: false` in package.json
- [ ] Proper conditional exports (ESM + CJS + types)
