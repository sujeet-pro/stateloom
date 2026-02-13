# Skill: /update-docs

Update existing documentation to reflect code changes, fix inaccuracies, or improve clarity.

## When to Use

- Updating docs after a code change
- Fixing inaccuracies in existing documentation
- Improving clarity or adding missing examples
- Command: `/update-docs <path> <description>`

## Required Reading (MUST read before starting)

1. `docs/contributing/documentation-guidelines.md` — Writing style, structure, conventions
2. The target document being updated
3. Related source code (if documenting API behavior)

## Workflow

### 1. Read the current document

- Understand the existing structure and content
- Identify what needs to change and why

### 2. Read the source code

If the update is triggered by a code change:

- Read the changed code
- Verify the new behavior by reading tests
- Identify what documentation is now inaccurate
- Check that JSDoc in source files matches documentation (they should be consistent)

### 3. Plan the update

- What sections need to change?
- Are there new API surfaces to document?
- Are there deprecated/removed features to note?
- Do examples need updating?
- Do Mermaid diagrams need updating?
- Does the package documentation follow the mandatory structure? (see `docs/contributing/documentation-guidelines.md`)
  - Title, install, size, overview diagram, quick start, guide, API reference, patterns, how it works, TypeScript, when to use

### 4. Apply updates

- Update code examples to reflect current behavior
- Update Mermaid diagrams if architecture changed
- Update API signatures and descriptions
- Add new patterns or usage examples
- Remove deprecated content
- Fix any inaccuracies

### 5. Cascading docs check

After updating docs, verify that docs for packages that depend on this one still accurately reference the updated APIs:

- Identify packages that depend on this one (check `packages/*/package.json`)
- Review their docs in `docs/api/<dependent>/` for references to updated APIs
- Update dependent docs if they contain stale references or outdated patterns

### 6. Review

- [ ] Code examples compile and run with current code
- [ ] Mermaid diagrams are accurate
- [ ] Internal links still work
- [ ] No stale references to old behavior
- [ ] Consistent with the rest of the documentation
- [ ] No filler added

## Output Checklist

- [ ] Update is confined to the relevant scope
- [ ] Code examples are valid and current
- [ ] Mermaid diagrams are accurate
- [ ] Links are valid
- [ ] Consistent terminology
- [ ] No stale content remaining
- [ ] Every exported function/type has an API Reference entry with: signature, parameter table, return value, example, key behaviors
- [ ] Guide section walks through all features progressively
- [ ] JSDoc in source code is consistent with documentation
