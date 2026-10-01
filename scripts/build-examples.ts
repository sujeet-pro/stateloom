import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { buildExamples } from '@pagesmith/presets';

const projectRoot = resolve(import.meta.dirname, '..');
const manifest = JSON.parse(
  readFileSync(resolve(projectRoot, 'examples/pagesmith.manifest.json'), 'utf8'),
);
const outDir = resolve(projectRoot, 'docs/.vitepress/dist');

const pnpmAvailable = spawnSync('pnpm', ['--version'], { stdio: 'ignore' }).status === 0;
const portableManifest = pnpmAvailable
  ? manifest
  : manifest.map((entry: { buildCommand: string[] }) => {
      if (entry.buildCommand[0] !== 'pnpm') return entry;
      if (entry.buildCommand[1] === 'build') {
        return {
          ...entry,
          buildCommand: ['npm', 'run', 'build', '--', ...entry.buildCommand.slice(2)],
        };
      }
      return { ...entry, buildCommand: ['npm', 'exec', '--', ...entry.buildCommand.slice(1)] };
    });

const built = await buildExamples({
  projectDir: projectRoot,
  examplesDir: 'examples',
  outDir,
  manifest: portableManifest,
});

console.info(`Built ${built.length} StateLoom demos into ${outDir}.`);
