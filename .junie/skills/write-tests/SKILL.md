---
name: write-tests
description: Add focused StateLoom tests for public behavior, reactivity, cleanup, edge cases, and package integrations.
---

# Write tests

Read the target implementation and existing tests before choosing a test boundary.

- Cover happy paths, empty and boundary inputs, errors, subscriptions, batching, and disposal where relevant.
- Prefer deterministic unit tests; use integration tests for package wiring.
- Run the narrow test first, then the affected package test and type check.
