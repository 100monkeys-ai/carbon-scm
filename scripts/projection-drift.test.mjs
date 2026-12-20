// Tests for the projection drift check, scripts/projection-drift.mjs.
// Run: npm test (node --test). No network: the live hash is a fixture.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { PROJECTED, deployDecision, projectionDigest } from './projection-drift.mjs';

async function tree(files) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'projection-'));
  for (const [rel, body] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(root, rel)), { recursive: true });
    await fs.writeFile(path.join(root, rel), body);
  }
  return root;
}

const base = {
  'content/spec/lanes.md': '# 5. Lanes\nR5.32c\n',
  'content/spec/meta.json': '{"pages":["lanes"]}',
  'content/docs/cli/index.md': '# carbon\n',
  'content/docs/api/lanes.mdx': '# lanes\n',
  'public/api/carbon-mcp-api.json': '{"api_version":"1.14.1"}',
};

test('the projection is what sync-spec and sync-cli write, and nothing else', () => {
  assert.deepEqual(PROJECTED, ['content/spec', 'content/docs/cli', 'content/docs/api', 'public/api', 'public/cli']);
});

test('the digest is a SHA-256 that moves with any projected byte or path, and only with them', async () => {
  const a = await projectionDigest(await tree(base));
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.equal(await projectionDigest(await tree(base)), a, 'the same projection, the same digest');
  const edited = await projectionDigest(await tree({ ...base, 'content/spec/lanes.md': '# 5. Lanes\nR5.32c\nR5.34a\n' }));
  assert.notEqual(edited, a, 'a spec page edited');
  const added = await projectionDigest(await tree({ ...base, 'content/spec/lanes-3.md': '# 5c\n' }));
  assert.notEqual(added, a, 'a spec page added');
  const moved = { ...base };
  delete moved['content/docs/cli/index.md'];
  moved['content/docs/cli/start.md'] = '# carbon\n';
  assert.notEqual(await projectionDigest(await tree(moved)), a, 'a page renamed');
  const hand = await projectionDigest(await tree({ ...base, 'content/docs/index.mdx': 'hand-written', 'public/projection.sha256': 'x' }));
  assert.equal(hand, a, 'committed pages and the digest file itself are not projection');
});

test('a scheduled run deploys only when the live site serves another projection', () => {
  const now = 'b'.repeat(64);
  assert.equal(deployDecision({ event: 'schedule', local: now, live: now }).deploy, false);
  const moved = deployDecision({ event: 'schedule', local: now, live: 'a'.repeat(64) });
  assert.equal(moved.deploy, true);
  assert.match(moved.reason, /projection moved/);
  const none = deployDecision({ event: 'schedule', local: now, live: null });
  assert.equal(none.deploy, true);
  assert.match(none.reason, /names no projection/);
});

test('a push or a manual dispatch always deploys', () => {
  const now = 'c'.repeat(64);
  for (const event of ['push', 'workflow_dispatch']) {
    assert.equal(deployDecision({ event, local: now, live: now }).deploy, true, event);
  }
});
