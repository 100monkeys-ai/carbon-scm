// Tests for the API projection of scripts/sync-cli.mjs (ADR-0009 D1, D4).
// Run: npm test (node --test). No network: the catalog here is a fixture.
import assert from 'node:assert/strict';
import test from 'node:test';

import { API_META_KEY, apiCatalog, apiPages, canonicalPretty, isRestated, olderVersion, roleLabel, specRoles, surfaceHash } from './sync-cli.mjs';

const CH8 = [
  '| Role | SCM tools |',
  '| --- | --- |',
  '| viewer | every read: `trees.get`, `blobs.get`; and `lanes.approve` |',
  '| editor | every write: `lanes.land` |',
  '| admin | every write of the reserved page `.landing-rules` (R5.32b), `archives.push`; the workspace settings `trunk_protected` |',
  '| token | no workspace role; the token\'s own conditions decide: `tokens.mint_execution` (R8.4) and `tokens.revoke_execution` (8.4) |',
].join('\n');

const tool = (name, extra = {}) => ({ name, description: `${name}. Details: https://vendor.example/docs`, inputSchema: { type: 'object' }, ...extra });

const fixture = () => ({
  format: 'carbon-mcp-catalog/1',
  api_version: '1.0.0',
  protocol_version: '2025-11-25',
  server: { name: 'any', version: '1.0.0' },
  tools: [
    tool('pages.read'),
    tool('trees.get'),
    tool('blobs.get', { _meta: { [API_META_KEY]: '1.0.0' } }),
    tool('lanes.approve', { _meta: { [API_META_KEY]: '1.0.0', other: 1 } }),
    tool('lanes.land'),
    tool('archives.push'),
    tool('tokens.mint_execution'),
    tool('tokens.revoke_execution'),
  ],
  resources: { resources: [{ uri: 'nn://x', name: 'x' }], templates: [] },
  prompts: [{ name: 'p' }],
});

test('specRoles reads every row of the role table, the token row included', () => {
  const roles = specRoles(CH8);
  assert.equal(roles.size, 7);
  assert.equal(roles.get('lanes.approve'), 'viewer');
  assert.equal(roles.get('archives.push'), 'admin');
  assert.equal(roles.get('tokens.mint_execution'), 'token');
  assert.equal(roleLabel('token'), 'no workspace role (an execution-token tool)');
});

test('apiCatalog keeps only the SCM tools, no resource, no prompt, and rehashes', () => {
  const api = apiCatalog(fixture(), specRoles(CH8));
  assert.deepEqual(api.tools.map((t) => t.name), [
    'archives.push', 'blobs.get', 'lanes.approve', 'lanes.land', 'tokens.mint_execution', 'tokens.revoke_execution', 'trees.get',
  ]);
  assert.deepEqual(api.resources, { resources: [], templates: [] });
  assert.deepEqual(api.prompts, []);
  assert.equal(api.catalog_sha256, surfaceHash(api));
  // The marker names the version, which is not in the hash: it is dropped.
  assert.equal(api.tools[1]._meta, undefined);
  assert.deepEqual(api.tools[2]._meta, { other: 1 });
});

test('a marked and an unmarked capture of one surface are the same bytes', () => {
  const roles = specRoles(CH8);
  const unmarked = fixture();
  for (const t of unmarked.tools) delete t._meta?.[API_META_KEY];
  unmarked.tools[2] = tool('blobs.get');
  const a = canonicalPretty(apiCatalog(fixture(), roles));
  const b = canonicalPretty(apiCatalog(unmarked, roles));
  assert.equal(a, b);
  // Projecting twice changes nothing.
  assert.equal(canonicalPretty(apiCatalog(JSON.parse(a), roles)), a);
});

test('the canonical bytes and hash are the CLI\'s (src/catalog.rs), byte for byte', () => {
  // The CLI's `carbon api verify` accepts exactly these bytes, with this hash.
  const api = apiCatalog(fixture(), specRoles(CH8));
  const text = canonicalPretty(api);
  assert.ok(text.startsWith('{\n  "api_version": "1.0.0",\n  "catalog_sha256": "'));
  assert.ok(text.endsWith('}\n'));
  assert.equal(api.catalog_sha256, CLI_VECTOR_SHA256);
});

test('a catalog missing an SCM tool fails', () => {
  const c = fixture();
  c.tools = c.tools.filter((t) => t.name !== 'tokens.revoke_execution');
  assert.throws(() => apiCatalog(c, specRoles(CH8)), /lacks 1 of the 7 SCM tools.*tokens\.revoke_execution/);
});

test('an older API version’s catalog may lack a tool a later version added; the current one may not', () => {
  const c = fixture();
  c.tools = c.tools.filter((t) => t.name !== 'tokens.revoke_execution');
  const api = apiCatalog(c, specRoles(CH8), '1.2.0');
  assert.equal(api.tools.length, 6);
  assert.ok(!api.tools.some((t) => t.name === 'tokens.revoke_execution'));
  assert.throws(() => apiCatalog(c, specRoles(CH8), '1.0.0'), /lacks 1 of the 7 SCM tools/);
  assert.throws(() => apiCatalog(c, specRoles(CH8), null), /lacks 1 of the 7 SCM tools/);
  assert.equal(olderVersion('1.1.0', '1.2.0'), true);
  assert.equal(olderVersion('1.2.0', '1.2.0'), false);
  assert.equal(olderVersion('1.10.0', '1.9.0'), false);
  assert.equal(olderVersion('x', '1.2.0'), false);
});

test('the reference names no vendor and shows the token role', () => {
  const roles = specRoles(CH8);
  const pages = apiPages(apiCatalog(fixture(), roles), roles);
  const all = pages.map((p) => p.content).join('\n');
  assert.doesNotMatch(all, /Forge|## Resources|## Prompts/);
  assert.match(all, /role: no workspace role \(an execution-token tool\)/);
  // The pages show each description as the catalog carries it.
  assert.match(all, /trees\.get\. Details: https:\/\/vendor\.example\/docs/);
  assert.deepEqual(pages.map((p) => p.file).sort(), ['archives.md', 'blobs.md', 'index.md', 'lanes.md', 'meta.json', 'tokens.md', 'trees.md']);
});

// Computed by apiCatalog and accepted by `carbon api verify` (CLI 1.0.0) as canonical with this hash.
test('only a named restatement lets two release cuts of one API version differ', () => {
  assert.equal(isRestated('1.0.0', '57e7cfe84d2d083cafa67d2517f205b0962e535bd8e8983f532fa451bb2d72dc'), true);
  assert.equal(isRestated('1.0.0', 'a'.repeat(64)), false);
  assert.equal(isRestated('1.1.0', '57e7cfe84d2d083cafa67d2517f205b0962e535bd8e8983f532fa451bb2d72dc'), false);
});

const CLI_VECTOR_SHA256 = 'd9809f8754b0810242a9863d2cff7ae9ebbc2dcf73abf3b0fd39f4ced3932732';
