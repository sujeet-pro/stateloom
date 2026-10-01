---
name: review-code
description: Review StateLoom changes for correctness, API compatibility, reactivity behavior, tests, and package-boundary violations.
---

# Review code

Read the changed files and their package guidance first. Prioritize concrete regressions over style preferences.

- Check public exports, lifecycle cleanup, subscriptions, batching, and error paths.
- Check tests for empty, boundary, disposal, and cross-package cases.
- Report findings with file paths and actionable severity; state when no findings remain.
