---
name: write-code
description: Implement StateLoom features and packages while preserving strict TypeScript, package boundaries, and public API compatibility.
---

# Write code

Read `AGENTS.md`, the target package guidance, and the relevant existing implementation before editing.

- Keep framework adapters separate from core packages.
- Add focused tests for new behavior and run the affected package checks.
- Use `pnpm` and the repository's existing scripts; do not edit generated output by hand.
- Run `pnpm lint`, the affected tests, and type checks before reporting completion.
