import fs from 'node:fs';
import path from 'node:path';

/**
 * Build-time sync script for carbon-scm.com (Fumadocs).
 * Pulls normative specification chapters from the `spec/` pages of the
 * `carbon-scm` workspace (`9cdb44d4-8f08-4972-9482-2f1b895ee432`) on
 * instance `100monkeys-ai`.
 */
export const SPEC_SOURCE = {
  instance: '100monkeys-ai',
  workspaceId: '9cdb44d4-8f08-4972-9482-2f1b895ee432',
  indexPath: 'spec',
  chapters: [
    'spec/introduction',
    'spec/data-model',
    'spec/content-addressing-and-seal',
    'spec/trees-and-revisions',
    'spec/changesets-and-trunk',
    'spec/lanes',
    'spec/lanes-2',
    'spec/cuts-and-snapshots',
    'spec/git-archive',
    'spec/identity-tokens-and-reach',
    'spec/hooks',
    'spec/conformance',
    'spec/conformance-2',
    'spec/sources',
    'spec/draft-2-extensions',
    'spec/license',
  ],
};

const outDir = path.resolve(process.cwd(), 'content/docs/spec');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, '_manifest.json'),
  JSON.stringify({ syncedAt: new Date().toISOString(), source: SPEC_SOURCE }, null, 2) + '\n'
);
console.log(`Wrote spec manifest for ${SPEC_SOURCE.chapters.length} chapters to ${outDir}`);
