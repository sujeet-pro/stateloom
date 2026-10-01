import { resolve } from 'node:path';
import { validateDocs } from '@pagesmith/presets/docs';

const result = await validateDocs({
  configPath: resolve(import.meta.dirname, '../pagesmith.config.json5'),
  requireCanonicalInternalLinks: false,
  requiredOutputFiles: [],
  excludeBuildDirs: ['demos'],
});

console.info(`Pagesmith validation: ${result.errors} error(s), ${result.warnings} warning(s).`);
process.exit(result.passed ? 0 : 1);
