# Skill: /review-package

Comprehensive package audit covering code quality, test coverage, performance, DX, and dependency impact.

## When to Use

- Auditing a package before release
- Deep quality review beyond code style
- Identifying performance bottlenecks and DX issues
- Checking cascading impact on dependent packages
- Command: `/review-package <package-name>`

## Required Reading (MUST read before starting)

1. `docs/contributing/coding-guidelines.md` — TypeScript standards, naming, patterns
2. `docs/contributing/testing-guidelines.md` — Coverage targets, test patterns, running tests
3. `docs/architecture/layer-scoping.md` — Package boundaries, dependency rules
4. `docs/architecture/architecture-overview.md` — Dependency graph, key interfaces

## Workflow

### 1. Read all source and tests

- Read every file in `packages/<name>/src/`
- Read every file in `packages/<name>/__tests__/`
- Read the package README in `docs/api/<name>/`
- Map the internal module dependency graph

### 2. Run tests with coverage

```bash
pnpm turbo run test --filter=@stateloom/<package> -- --coverage
```

Record:

- Overall coverage percentages (statements, branches, functions, lines)
- Files below the 95% threshold
- Uncovered branches and edge cases

### 3. Performance audit

Check the source code for:

- [ ] **Unnecessary allocations** — object/array creation in hot paths (signal reads, computed evaluations)
- [ ] **Closure captures** — closures retaining references larger than needed
- [ ] **Missed memoization** — repeated computation of the same derived values
- [ ] **Batching efficiency** — multiple synchronous notifications that could be coalesced
- [ ] **Structural sharing opportunities** — deep cloning where shallow copy would suffice
- [ ] **Memory leak vectors** — subscriptions without cleanup, growing internal maps, retained references
- [ ] **Tree-shaking blockers** — barrel exports that defeat dead code elimination, side effects in module scope

### 4. DX audit

Evaluate the developer experience:

- [ ] **API consistency** — naming and patterns align with other `@stateloom/*` packages
- [ ] **TypeScript inference quality** — hover types in IDEs are readable, not deeply nested generics
- [ ] **Error messages** — errors are actionable and guide the developer toward a fix
- [ ] **JSDoc completeness** — every export has summary, `@param`, `@returns`, and `@example`
- [ ] **JSDoc accuracy** — JSDoc descriptions match actual behavior (verify against tests)
- [ ] **Import ergonomics** — clean public API surface, no internal leaks via exports

### 5. Best practices audit

- [ ] **Framework-specific patterns** (if adapter) — follows framework idioms (React hooks rules, Vue composable conventions, etc.)
- [ ] **Modern API usage** — uses current framework/platform APIs, no deprecated patterns
- [ ] **Disposal/cleanup patterns** — all subscriptions, timers, and listeners are properly cleaned up
- [ ] **Error handling** — errors at boundaries are caught and surfaced meaningfully
- [ ] **Defensive coding** — validates inputs at public API boundaries, trusts internal code

### 6. Dependency impact analysis

Identify all packages that import from this one:

```bash
# Search for imports of this package across the monorepo
grep -r "@stateloom/<package>" packages/*/src/ --include="*.ts" -l
grep -r "@stateloom/<package>" examples/ --include="*.ts" --include="*.tsx" -l
```

For each dependent:

- Check if current behavior changes would affect them
- Verify their tests still pass
- Verify their docs still reference correct APIs

### 7. Generate review report

Use this format:

```
## Package Review: @stateloom/<package>

### Summary
- Coverage: X% statements, X% branches, X% functions, X% lines
- Files reviewed: N source files, N test files
- Dependent packages: list

### Critical (must fix)
- [file:line] Description — why it's critical

### Important (should fix)
- [file:line] Description — impact if not fixed

### Minor (nice to have)
- [file:line] Description — improvement suggestion

### Positive
- What's done well — patterns worth preserving
```

### 8. Apply fixes

For each issue found:

1. Fix the issue in source code
2. Update or add tests to cover the fix
3. Run tests after each change to ensure no regressions

Priority order: correctness > type safety > performance > DX > style

### 9. Validate

```bash
pnpm turbo run typecheck --filter=@stateloom/<package>
pnpm turbo run lint --filter=@stateloom/<package>
pnpm turbo run test --filter=@stateloom/<package>
pnpm turbo run build --filter=@stateloom/<package>
```

Also validate dependent packages:

```bash
# For each dependent package identified in step 6
pnpm turbo run test --filter=@stateloom/<dependent>
```

All must pass before the review is complete.

## Output Checklist

- [ ] All source files reviewed against coding guidelines
- [ ] Test coverage measured and gaps identified
- [ ] Performance audit completed (allocations, memoization, batching, memory leaks, tree-shaking)
- [ ] DX audit completed (API consistency, type inference, error messages, JSDoc)
- [ ] Best practices audit completed (framework patterns, cleanup, error handling)
- [ ] Dependency impact analyzed (all dependents identified and verified)
- [ ] Review report generated with Critical/Important/Minor/Positive sections
- [ ] All fixes applied and validated
- [ ] All dependent packages verified (tests pass, docs accurate)
- [ ] `typecheck + lint + test + build` all pass
