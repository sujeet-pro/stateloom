---
name: review-package
description: Audit a StateLoom package for API design, dependency boundaries, build output, tests, documentation, and release readiness.
---

# Review package

Read the package manifest, source exports, tests, README, and dependent package manifests.

- Check runtime dependencies, peer dependencies, exports, and Node 24 compatibility.
- Check type declarations, build artifacts, test coverage, and docs links.
- Run the package lint, typecheck, build, and tests; report blockers separately from follow-up improvements.
