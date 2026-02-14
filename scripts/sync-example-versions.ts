/**
 * Sync @stateloom/* dependency versions in example projects.
 *
 * Examples use real npm version ranges (not workspace:^) so that StackBlitz
 * can install them from the registry. This script reads the version from
 * packages/core/package.json and updates all @stateloom/* dependencies
 * across every example to match.
 *
 * Usage:
 *   pnpm sync-example-versions
 *   pnpm sync-example-versions 1.2.3-beta.0   # override version explicitly
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const EXAMPLES_DIR = join(ROOT, 'examples');
const SCOPE = '@stateloom/';

function getVersion(): string {
  const override = process.argv[2];
  if (override) {
    return override;
  }

  const corePkg = JSON.parse(readFileSync(join(ROOT, 'packages', 'core', 'package.json'), 'utf-8'));
  return corePkg.version as string;
}

function getExampleDirs(): string[] {
  return readdirSync(EXAMPLES_DIR).filter((name) => {
    const fullPath = join(EXAMPLES_DIR, name);
    return (
      statSync(fullPath).isDirectory() &&
      statSync(join(fullPath, 'package.json'), { throwIfNoEntry: false })?.isFile()
    );
  });
}

function updateDeps(deps: Record<string, string> | undefined, versionRange: string): boolean {
  if (!deps) return false;
  let changed = false;
  for (const key of Object.keys(deps)) {
    if (key.startsWith(SCOPE) && deps[key] !== versionRange) {
      deps[key] = versionRange;
      changed = true;
    }
  }
  return changed;
}

function main(): void {
  const version = getVersion();
  const versionRange = `^${version}`;
  const examples = getExampleDirs();

  console.log(`Syncing examples to @stateloom/* ${versionRange}\n`);

  let totalUpdated = 0;

  for (const example of examples) {
    const pkgPath = join(EXAMPLES_DIR, example, 'package.json');
    const raw = readFileSync(pkgPath, 'utf-8');
    const pkg = JSON.parse(raw);

    const depsChanged = updateDeps(pkg.dependencies, versionRange);
    const devDepsChanged = updateDeps(pkg.devDependencies, versionRange);

    if (depsChanged || devDepsChanged) {
      writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
      console.log(`  updated: examples/${example}`);
      totalUpdated++;
    } else {
      console.log(`  ok:      examples/${example}`);
    }
  }

  console.log(`\nDone. ${totalUpdated} example(s) updated.`);
}

main();
