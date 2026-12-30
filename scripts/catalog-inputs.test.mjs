// The inputs of .carbon/pipelines/carbon-scm-site-catalog.yaml have the form
// Carbon gives them: a lane label, and a composition_hash of 64 hex characters
// (zaru ITEM-2491). The step checks that before anything else. This runs the
// step's own lines, from its first up to the one that copies the tree.
//
// They are taken from the pipeline file as text, not as YAML, so that this file
// needs no package and carbon-scm-site-ci runs it. What the file says as YAML
// is tested in carbon-pipelines.test.mjs.
// Run: npm test (node --test). No network. It needs `sh`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const file = new URL('../.carbon/pipelines/carbon-scm-site-catalog.yaml', import.meta.url);

/** The lines of the file's one script before its `cp -a`, without their indent. */
const checksOf = (text) => {
  assert.equal(text.match(/^ *- \|$/gm)?.length, 1, 'the pipeline has one script');
  const found = text.match(/^( *)- \|\n([\s\S]*?)^\1  cp -a /m);
  assert.ok(found, 'the script copies the tree after its checks');
  const indent = `${found[1]}  `;
  return found[2]
    .split('\n')
    .map((line) => {
      assert.ok(line === '' || line.startsWith(indent), `a line of the script is indented as the others: ${line}`);
      return line.slice(indent.length);
    })
    .join('\n');
};

const lane = 'spec/api-4-3-0';
const hash = '0123456789abcdef'.repeat(4);

const run = (SPEC_LANE, COMPOSITION_HASH) =>
  spawnSync('sh', ['-c', `${checksOf(readFileSync(file, 'utf8'))}\necho passed`], {
    env: { PATH: process.env.PATH, SPEC_LANE, COMPOSITION_HASH },
    encoding: 'utf8',
  });

const refused = (ran, value) => {
  const shown = JSON.stringify(value);
  assert.equal(ran.status, 1, `${shown} is refused`);
  assert.equal(ran.stdout, '', shown);
  assert.match(ran.stderr, /does not have the form/, shown);
  if (value !== '') assert.ok(!ran.stderr.includes(value), `${shown} is not repeated`);
};

test('the catalog step takes a lane label and a composition_hash as Carbon gives them', () => {
  for (const label of [lane, 'a', '4.3.0', 'zaru-fleet/names_and.short-answers', 'a'.repeat(128)]) {
    const ran = run(label, hash);
    assert.equal(ran.status, 0, `${label}: ${ran.stderr}`);
    assert.equal(ran.stdout, 'passed\n', label);
  }
});

test('the catalog step refuses a spec_lane that does not have the form of a lane label', () => {
  for (const label of [
    '',
    '-from',
    '.hidden',
    '/spec',
    'spec/',
    'spec//api',
    'spec/-api',
    'Spec/API',
    'spec api',
    'spec/(api)',
    'spec#api',
    'spec/api\nsecond',
    'spec/api\n',
    'a'.repeat(256),
  ]) {
    refused(run(label, hash), label);
  }
});

test('the catalog step refuses a composition_hash that is not 64 hex characters', () => {
  for (const value of [
    '',
    hash.slice(1),
    `${hash}0`,
    hash.toUpperCase(),
    `g${hash.slice(1)}`,
    `(${hash.slice(2)})`,
    `${hash}\n`,
    `${hash}\n${hash}`,
  ]) {
    refused(run(lane, value), value);
  }
});
