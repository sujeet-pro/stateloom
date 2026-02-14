#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIST_DIR="$REPO_ROOT/docs/.vitepress/dist"
DEMOS_DIR="$DIST_DIR/demos"

# 1. Build VitePress docs
pnpm docs:build

# 2. Build & copy Vite-based examples
mkdir -p "$DEMOS_DIR"
for example in react-vite vue-vite solid-vite svelte-vite vanilla-js; do
  echo "Building $example..."
  (cd "$REPO_ROOT/examples/$example" && pnpm build)
  mkdir -p "$DEMOS_DIR/$example"
  cp -r "$REPO_ROOT/examples/$example/dist/"* "$DEMOS_DIR/$example/"
done

# 3. Build & copy Angular example
echo "Building angular..."
(cd "$REPO_ROOT/examples/angular" && pnpm ng build --base-href "/stateloom/demos/angular/")
mkdir -p "$DEMOS_DIR/angular"
cp -r "$REPO_ROOT/examples/angular/dist/angular/browser/"* "$DEMOS_DIR/angular/"

echo "Site build complete: $DIST_DIR"
