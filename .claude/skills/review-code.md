# Skill: /review-code

Review and refactor existing code for quality, correctness, and guideline compliance.

## When to Use

- Reviewing a PR or set of changes
- Auditing a package for guideline compliance
- Refactoring code for readability, performance, or correctness
- Command: `/review-code [<package-or-path>]`

## Required Reading (MUST read before starting)

1. `docs/contributing/coding-guidelines.md` — TypeScript standards, naming, patterns
2. `docs/architecture/layer-scoping.md` — Package boundaries, dependency rules
3. `docs/architecture/architecture-overview.md` — Dependency graph, key interfaces

## Workflow

### 1. Scope the review

- If a specific path is given, focus on those files
- If a package is given, review all source files in `src/` and tests in `__tests__/`
- If no scope is given, review the entire `packages/` directory

### 2. Read the code

- Read all source files in scope
- Read all test files in scope
- Understand the purpose of each module and function
- Map the internal dependency graph

### 3. Audit against guidelines

Check each file against the coding guidelines:

#### TypeScript Compliance

- [ ] No `enum` — uses `as const` objects
- [ ] No `namespace` — uses ES modules
- [ ] No `any` — uses `unknown` with type guards
- [ ] No `as` type assertions without `// SAFETY:` comment explaining soundness
- [ ] No non-null assertions `!` — uses explicit null checks or optional chaining
- [ ] No `@ts-expect-error` outside test files; test uses must have a description
- [ ] `import type` used for type-only imports
- [ ] `verbatimModuleSyntax` compatible
- [ ] Named exports only (no default exports)
- [ ] `readonly` used where appropriate

#### Type Quality

- [ ] `satisfies` used instead of `as` for object literal validation
- [ ] `NoInfer<T>` used where applicable to control inference direction
- [ ] Generic constraints are as narrow as possible (not bare `<T>`)
- [ ] `interface` extending preferred over intersection (`&`) for object types
- [ ] Hover types are readable in IDE (no deeply nested conditional types)
- [ ] Branded types used for domain identifiers where applicable
- [ ] `@typeParam` documented on all generic interfaces/types

#### Code Structure

- [ ] One file = one concern
- [ ] Functions are small and focused
- [ ] Descriptive names (no `data`, `temp`, `thing`)
- [ ] Early returns, minimal nesting (max 3 levels)
- [ ] No `console.log` in library code
- [ ] Factory functions preferred over classes
- [ ] `#` prefix for private fields

#### Layer Boundaries

- [ ] No imports from higher layers
- [ ] Core has no platform-specific APIs
- [ ] Framework adapters peer-depend on their framework
- [ ] Middleware packages depend only on core

#### Bundle Impact

- [ ] No unnecessary imports
- [ ] Tree-shakeable exports (`sideEffects: false`)
- [ ] No runtime dependencies that could be peer deps

#### DX Audit

- [ ] API ergonomics — intuitive function signatures, minimal boilerplate
- [ ] Type inference quality — hover types in IDEs are readable, not deeply nested
- [ ] Error message helpfulness — errors guide the developer toward a fix
- [ ] JSDoc completeness — every export has summary, `@param`, `@returns`, `@example`

#### Performance

- [ ] No unnecessary allocations (object/array creation in hot paths)
- [ ] Subscriber/listener cleanup in all code paths (no memory leaks)
- [ ] `Set` used over `Array` for subscriber collections (O(1) add/remove)
- [ ] `WeakMap`/`WeakRef` for caches that should be garbage-collectible
- [ ] Missed memoization opportunities (repeated computation of the same values)
- [ ] Batching opportunities (multiple synchronous updates that could be coalesced)
- [ ] Tree-shaking impact (barrel exports that defeat dead code elimination)
- [ ] Performance-sensitive code documented with `// PERF:` comments

### 4. Check test coverage

- [ ] Every source file has a corresponding test file
- [ ] Tests cover happy path, edge cases, error conditions
- [ ] Coverage meets 95% threshold
- [ ] Type tests exist for public API

Verify coverage:

```bash
pnpm turbo run test --filter=@stateloom/<package> -- --coverage
```

### 5. Plan fixes

If issues are found:

- Prioritize by severity: correctness > type safety > style > performance
- Group related fixes together
- If changes are large, propose a staged plan before editing

### 6. Apply fixes

- Fix issues while preserving existing behavior
- Run tests after each change to ensure no regressions
- If splitting files: update all import paths

### 7. Validate

```bash
pnpm turbo run typecheck --filter=@stateloom/<package>
pnpm turbo run lint --filter=@stateloom/<package>
pnpm turbo run test --filter=@stateloom/<package>
pnpm turbo run build --filter=@stateloom/<package>
```

All must pass before the review is complete.

### 8. Update docs if needed

- If behavior changed: update the layer README
- If internal structure changed: update architecture docs

## Review Report Format

When reporting findings, use this format:

```
## Review: @stateloom/<package>

### Critical (must fix)
- [file:line] Description of issue

### Important (should fix)
- [file:line] Description of issue

### Minor (nice to have)
- [file:line] Description of issue

### Positive
- What's done well
```

## Output Checklist

- [ ] All files in scope reviewed against coding guidelines
- [ ] Layer boundary violations identified and fixed
- [ ] TypeScript compliance verified (no enums, no any, import type)
- [ ] Test coverage checked and gaps identified
- [ ] All fixes validated (typecheck + lint + test + build pass)
- [ ] Documentation updated if behavior changed
