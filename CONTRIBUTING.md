# Contributing to StateLoom

Thank you for your interest in contributing to StateLoom! This document provides a quick overview of how to get started.

For the full contributor guide, see [docs/contributing/](./docs/contributing/README.md).

## Quick Start

```bash
# Fork and clone the repository
git clone https://github.com/<your-username>/stateloom.git
cd stateloom

# Enable corepack and install dependencies
corepack enable
pnpm install

# Build all packages
pnpm build

# Run all tests
pnpm test
```

## Development Workflow

1. Create a branch: `git checkout -b feat/my-feature`
2. Make your changes following the [coding guidelines](./docs/contributing/coding-guidelines.md)
3. Write tests (95%+ coverage required)
4. Run validation: `pnpm lint && pnpm typecheck && pnpm build && pnpm test`
5. Create a changeset if you changed published code: `pnpm changeset`
6. Submit a pull request

## Key Resources

| Resource                 | Path                                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------------- |
| Coding Guidelines        | [`docs/contributing/coding-guidelines.md`](./docs/contributing/coding-guidelines.md)               |
| Testing Guidelines       | [`docs/contributing/testing-guidelines.md`](./docs/contributing/testing-guidelines.md)             |
| Documentation Guidelines | [`docs/contributing/documentation-guidelines.md`](./docs/contributing/documentation-guidelines.md) |
| Monorepo Tooling         | [`docs/contributing/monorepo-tooling.md`](./docs/contributing/monorepo-tooling.md)                 |
| Architecture Overview    | [`docs/architecture/architecture-overview.md`](./docs/architecture/architecture-overview.md)       |

## Code of Conduct

This project follows the [Contributor Covenant Code of Conduct](./CODE_OF_CONDUCT.md). By participating, you agree to uphold this code.
