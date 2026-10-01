#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIST_DIR="$REPO_ROOT/docs/.vitepress/dist"
# 1. Render diagrams and publish external demo output before the docs sync.
if command -v pnpm >/dev/null 2>&1; then
  pnpm run diagrams:build
  pnpm exec tsx scripts/build-examples.ts
  pnpm run docs:build
else
  npm run diagrams:build
  npx --no-install tsx scripts/build-examples.ts
  npm run docs:build
fi

echo "Site build complete: $DIST_DIR"
