// Tests for the release index's drift check, scripts/release-index-drift.mjs
// (carbon-scm ITEM-46). Run: npm test (node --test). No network: the cuts and
// the index here are fixtures.
import assert from 'node:assert/strict';
import test from 'node:test';

import { releaseIndexDrift } from './release-index-drift.mjs';

const url = 'https://carbon-scm.com/cli/releases.json';
const cuts = [
  { name: '5.0.1', created_at: '2026-12-23T07:31:00.000Z' },
  { name: 'batch-21-cli', created_at: '2026-12-22T11:32:00.000Z' },
  { name: '5.0.0', created_at: '2026-12-22T00:13:00.000Z' },
  { name: '4.0.0', created_at: '2026-12-21T12:27:00.000Z' },
  { name: 'v1.11.0', created_at: '2026-12-17T22:43:00.000Z' },
];
const index = (...versions) => ({ format: 'carbon-cli-releases/1', releases: versions.map((version) => ({ version })) });
const at = (iso) => Date.parse(iso);

test('an index without the newest releases is drift, naming each one and no other cut', () => {
  const msg = releaseIndexDrift({ cuts, index: index('4.0.0', '1.11.0'), url, now: at('2026-12-23T12:00:00Z') });
  assert.match(msg, /lacks the releases 5\.0\.1 \(cut 2026-12-23T07:31:00\.000Z\), 5\.0\.0 /);
  assert.match(msg, /carbon upgrade/);
  assert.doesNotMatch(msg, /batch-21-cli|4\.0\.0|1\.11\.0/);
});

test('an index with every release cut is no drift, a cut named vX.Y.Z included', () => {
  const now = at('2026-12-23T12:00:00Z');
  assert.equal(releaseIndexDrift({ cuts, index: index('5.0.1', '5.0.0', '4.0.0', '1.11.0'), url, now }), null);
});

test('a release cut within two hours may still be on its way', () => {
  const listed = index('5.0.0', '4.0.0', '1.11.0');
  assert.equal(releaseIndexDrift({ cuts, index: listed, url, now: at('2026-12-23T09:30:00Z') }), null);
  assert.match(releaseIndexDrift({ cuts, index: listed, url, now: at('2026-12-23T09:31:00Z') }), /lacks the release 5\.0\.1 /);
});

test('something that is not a release index is a failure, never a pass', () => {
  for (const bad of [null, {}, { format: 'other/1', releases: [] }, { format: 'carbon-cli-releases/1' }]) {
    assert.match(releaseIndexDrift({ cuts, index: bad, url, now: 0 }), /is not a release index/);
  }
});
