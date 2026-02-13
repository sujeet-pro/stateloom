# Skill: /write-docs

Write new documentation pages for the StateLoom project.

## When to Use

- Creating a new documentation page (guide, API reference, architecture doc)
- Documenting a new package or feature
- Command: `/write-docs <topic or scope>`

## Required Reading (MUST read before starting)

### Always Read

1. `docs/contributing/documentation-guidelines.md` — Writing style, Mermaid standards, document structure
2. `docs/architecture/design-philosophy.md` — Core design principles
3. `docs/README.md` — Documentation structure overview

### Read Based on Doc Type

| Doc Type          | Additional Reading                                         |
| ----------------- | ---------------------------------------------------------- |
| Layer/API docs    | `docs/architecture/layer-scoping.md` + target layer README |
| Architecture docs | `docs/architecture/architecture-overview.md`               |
| Guide/tutorial    | Relevant layer READMEs for API examples                    |
| Contributing docs | `docs/contributing/monorepo-tooling.md`                    |

### Read the Source Code

If documenting a specific package or feature:

- Read the implementation in `packages/<name>/src/`
- Read the tests in `packages/<name>/__tests__/`
- Understand actual behavior, not just intended behavior

## Workflow

### 1. Clarify scope and placement

- What is being documented?
- Where does this doc live in the folder structure?
- What's the target audience? (Adopting developers vs contributors)
- What existing docs does this relate to?

### 2. Read existing docs

- Read all docs in the same folder/section
- Check for overlapping content (avoid duplication)
- Understand the navigation flow (what comes before/after)

### 3. Research

For API documentation:

- Read the source code to verify behavior
- Run the code to confirm examples work
- Check test files for edge cases worth documenting

For architecture documentation:

- Read the design proposals in `docs/proposals/`
- Understand the rationale behind decisions

### 4. Outline

Plan the document structure based on document type:

#### Package Documentation (Layer READMEs) — Mandatory

Every `@stateloom/*` package **must** have comprehensive documentation in `docs/api/<package>/README.md`. Follow the full structure defined in `docs/contributing/documentation-guidelines.md`:

1. Title and one-line description
2. Install command (code-group: pnpm/npm/yarn) + size (gzipped)
3. Overview diagram (Mermaid) — visual map of the package's API surface
4. Quick Start — minimal complete example (< 15 lines)
5. Guide — step-by-step walkthrough with progressive complexity
6. API Reference — **every** exported function, interface, type, and constant:
   - Full type signature
   - Description + why you'd use it
   - Parameter table (name, type, description, default)
   - Return value description
   - At least one code example
   - Key behaviors as bullet list
   - Links to related APIs
7. Patterns — common usage patterns with complete examples
8. How It Works — internals explanation for contributors
9. TypeScript — type inference examples
10. When to Use — decision guidance, comparison with alternatives

#### Guide Pages

1. Title + description (1–2 sentences)
2. Quick Start code block
3. Step-by-step walkthrough
4. Complete example (copy-pasteable)
5. Next steps (links)

#### Architecture Documents

1. Title
2. Overview diagram (Mermaid)
3. Sections with clear boundaries
4. Decision tables
5. Diagrams for complex relationships

### 5. Write the document

#### Style Rules

- **Code-first**: Lead with examples, follow with explanation
- **Consumer perspective**: Document what developers need, not internals
- **Copy-pasteable**: Examples must work when copied into a project
- **Progressive disclosure**: Simple first, advanced later
- **No filler**: Every sentence earns its place

#### Mermaid Diagrams

Use diagrams for:

- Architecture and data flow
- Decision trees
- Temporal interactions (sequence diagrams)
- State machines / lifecycles

Rules:

- 5–15 nodes maximum
- Descriptive labels
- Prefer LR or TB orientation
- Use subgraphs to group concepts

#### Code Blocks

- Always specify language: `typescript`, `bash`, `jsonc`
- Use `title` for file paths
- Show only relevant code
- Examples must be valid TypeScript that compiles

#### Tables

Use for:

- Feature comparisons
- Decision matrices
- API parameter documentation

### 6. Cascading docs check

When writing docs for a package, check if dependent packages' docs need updates to reflect new patterns or API changes:

- Identify packages that depend on this one (check `packages/*/package.json`)
- Review their docs in `docs/api/<dependent>/` for references to APIs documented here
- Update dependent docs if patterns or API surfaces have changed

### 7. Review

- [ ] Code examples compile and run correctly
- [ ] Mermaid diagrams render without errors
- [ ] Internal links are valid
- [ ] Consistent terminology throughout
- [ ] Package names use full scope (`@stateloom/core`)
- [ ] Install commands are correct
- [ ] TypeScript examples follow strict mode
- [ ] No filler — every paragraph adds value
- [ ] Document follows the correct structure template

## Output Checklist

- [ ] Document created in correct location
- [ ] Follows the structure template for its type
- [ ] Code examples are valid and copy-pasteable
- [ ] Mermaid diagrams included where they clarify architecture/flow
- [ ] Consistent with existing documentation style
- [ ] Links to related documents included
- [ ] No overlap with existing docs
- [ ] Every exported function/type has an API Reference entry (for package docs)
- [ ] API Reference entries have: signature, description, parameter table, return value, example, key behaviors
- [ ] Guide section walks through all features progressively (for package docs)
