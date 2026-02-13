# StateLoom Claude Skills

Agent-agnostic skills for AI-assisted development of the `@stateloom/*` SDK.

## Available Skills

| Skill                                 | Command           | Purpose                                             |
| ------------------------------------- | ----------------- | --------------------------------------------------- |
| [write-code](./write-code.md)         | `/write-code`     | Implement new features, packages, or modules        |
| [review-code](./review-code.md)       | `/review-code`    | Review and refactor existing code                   |
| [write-tests](./write-tests.md)       | `/write-tests`    | Write or expand test coverage                       |
| [write-docs](./write-docs.md)         | `/write-docs`     | Write new documentation pages                       |
| [update-docs](./update-docs.md)       | `/update-docs`    | Update existing documentation                       |
| [review-package](./review-package.md) | `/review-package` | Comprehensive package audit (code, tests, perf, DX) |

## Core Principles

### For Code Skills

All code skills MUST read before starting:

- `docs/contributing/coding-guidelines.md` — TypeScript standards, naming, patterns
- `docs/contributing/testing-guidelines.md` — Coverage targets, test patterns
- `docs/architecture/layer-scoping.md` — Package boundaries and dependency rules
- `docs/contributing/monorepo-tooling.md` — Build, test, lint configuration

### For Documentation Skills

All doc skills MUST read before starting:

- `docs/contributing/documentation-guidelines.md` — Writing style, Mermaid, VitePress
- `docs/architecture/design-philosophy.md` — Design principles
- The relevant package README in `docs/api/`

### Universal Rules

1. **Read before writing**: Always read existing code/docs before modifying
2. **Tests are mandatory**: Every code change must include tests. Run tests after changes.
3. **Type safety**: No `any`, no enums, no TypeScript-only runtime features
4. **Layer boundaries**: Respect the dependency rules in `docs/architecture/layer-scoping.md`
5. **Bundle size**: Be conscious of bundle impact. Every import adds weight.
