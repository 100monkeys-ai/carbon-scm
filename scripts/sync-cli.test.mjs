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

// carbon-scm ADR-0009, Update of 2026-12-20 (zaru ITEM-1058).
test('the reference says a server names the API version it implements in _meta, not serverInfo.version', () => {
  const roles = specRoles(CH8);
  const all = apiPages(apiCatalog(fixture(), roles), roles)
    .map((p) => p.content)
    .join('\n');
  assert.match(all, /`initialize` result's `_meta\["carbon-scm\.com\/api"\]`/);
  assert.doesNotMatch(all, /serverInfo\.version`\)/);
});

// Computed by apiCatalog and accepted by `carbon api verify` (CLI 1.0.0) as canonical with this hash.
test('only a named restatement lets two release cuts of one API version differ', () => {
  assert.equal(isRestated('1.0.0', '57e7cfe84d2d083cafa67d2517f205b0962e535bd8e8983f532fa451bb2d72dc'), true);
  assert.equal(isRestated('1.0.0', 'a'.repeat(64)), false);
  // carbon-scm ITEM-49: release cut 4.0.0's catalog, superseded by 5.0.0's.
  assert.equal(isRestated('4.0.0', '2b13decd56ccbb313d8892dd5a2a8a300949022dc1f65f5d2a4c4b635ba21a95'), true);
  assert.equal(isRestated('4.1.0', '2b13decd56ccbb313d8892dd5a2a8a300949022dc1f65f5d2a4c4b635ba21a95'), false);
  assert.equal(isRestated('1.1.0', '57e7cfe84d2d083cafa67d2517f205b0962e535bd8e8983f532fa451bb2d72dc'), false);
});

const CLI_VECTOR_SHA256 = 'd9809f8754b0810242a9863d2cff7ae9ebbc2dcf73abf3b0fd39f4ced3932732';

// ---------------------------------------------------------------------------
// Release cuts, the release index and CLI surfaces (carbon-scm ADR-0004,
// Updates 2026-12-19: versions carry no "v"; upgrading, and comparing versions).
// ---------------------------------------------------------------------------

import crypto from 'node:crypto';
import { RELEASE_CUT, RELEASES_FORMAT, releaseDetails, releaseNotes, releasedCatalogs, releasesIndex } from './sync-cli.mjs';

test('a release cut is named X.Y.Z, or vX.Y.Z before 2026-12-19', () => {
  assert.equal(RELEASE_CUT.exec('2.0.0')?.[1], '2.0.0');
  assert.equal(RELEASE_CUT.exec('v1.11.0')?.[1], '1.11.0');
  for (const n of ['cli-grant-profiles', 'site-api-1-0-0-restated', 'v2.0', '2.0.0-rc1']) assert.equal(RELEASE_CUT.exec(n), null, n);
});

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

/** A fake MCP client over fixed cuts, trees at snapshots and blobs. */
function fakeClient(cuts, trees, notes = {}) {
  const blobs = new Map();
  for (const files of Object.values(trees)) for (const b of Object.values(files)) blobs.set(sha(b), b);
  return {
    async callTool(name, args) {
      if (name === 'cuts.list') return { cuts, next_offset: null };
      if (name === 'cuts.notes') return { changesets: notes[args.to] ?? [], next_offset: null };
      if (name === 'trees.get') {
        const files = trees[args.snapshot_id] ?? {};
        const es = Object.entries(files)
          .filter(([p]) => p.startsWith(args.path_prefix))
          .map(([path, b]) => ({ path, sha256: sha(b), size: b.length }));
        return { entries: es, next_offset: null };
      }
      if (name === 'blobs.get') {
        const b = blobs.get(args.sha256);
        return { content_base64: args.offset ? '' : b.toString('base64') };
      }
      throw new Error(`unexpected ${name}`);
    },
  };
}

const TOOLS = { 'cuts.list': 'cuts.list', 'cuts.notes': 'cuts.notes', 'trees.get': 'trees.get', 'blobs.get': 'blobs.get' };

function catalogBytes(version) {
  const c = fixture();
  c.api_version = version;
  c.catalog_sha256 = surfaceHash(c);
  return Buffer.from(canonicalPretty(c));
}

test('a bare release cut 2.0.0 produces its catalog, and v-named cuts still do', async () => {
  const roles = specRoles(CH8);
  const surface = Buffer.from(JSON.stringify({ format: 'carbon-cli-surface/1', commands: [] }));
  const cuts = [
    { name: '3.0.0', snapshot_id: 's3', created_at: '2026-12-21T00:00:00Z' },
    { name: '2.0.0', snapshot_id: 's2', created_at: '2026-12-19T18:12:40Z' },
    { name: 'cli-grant-profiles', snapshot_id: 'sx', created_at: '2026-12-17T23:46:32Z' },
    { name: 'v1.11.0', snapshot_id: 's1', created_at: '2026-12-17T22:43:25Z' },
  ];
  const trees = {
    s3: { 'api/catalog.json': catalogBytes('3.0.0'), 'cli-surface.json': surface },
    s2: { 'api/catalog.json': catalogBytes('2.0.0') },
    s1: { 'api/catalog.json': catalogBytes('1.18.1') },
  };
  const notes = {
    '3.0.0': [
      { group: 'feat', intent: 'lane item-903/carbon-upgrade: feat(cli): carbon upgrade' },
      { group: 'fix', intent: 'fix: a thing' },
    ],
  };
  const client = fakeClient(cuts, trees, notes);
  const found = [];
  const released = await releasedCatalogs(client, TOOLS, roles, RELEASE_CUT, '3.0.0', found);
  assert.deepEqual(released.map((r) => [r.version, r.cut]), [['3.0.0', '3.0.0'], ['2.0.0', '2.0.0'], ['1.18.1', 'v1.11.0']]);
  assert.deepEqual(found.map((f) => [f.version, f.api_version]), [['3.0.0', '3.0.0'], ['2.0.0', '2.0.0'], ['1.11.0', '1.18.1']]);

  const details = await releaseDetails(client, TOOLS, found);
  assert.deepEqual(details.map((d) => d.surface), [true, false, false]);
  const index = releasesIndex(details);
  assert.equal(index.format, RELEASES_FORMAT);
  assert.deepEqual(index.releases.map((r) => r.version), ['3.0.0', '2.0.0', '1.11.0']);
  const [r3, r2, r1] = index.releases;
  assert.equal(r3.surface, '/cli/surface-3.0.0.json');
  assert.equal(r2.surface, null);
  assert.equal(r2.assets_url, 'https://github.com/100monkeys-ai/carbon-cli/releases/download/nn/2.0.0/');
  assert.equal(r1.assets_url, 'https://github.com/100monkeys-ai/carbon-cli/releases/download/nn/v1.11.0/');
  assert.equal(r1.api_version, '1.18.1');
  assert.equal(r2.date, '2026-12-19T18:12:40Z');
  assert.equal(r3.notes, '### feat\n\n- feat(cli): carbon upgrade\n\n### fix\n\n- fix: a thing\n');
});

test('the index names every MAJOR a release accepts, and null for a release that carries no such file', async () => {
  const cuts = [
    { name: '3.1.0', snapshot_id: 's2', created_at: '2026-12-21T00:00:00Z' },
    { name: '3.0.0', snapshot_id: 's1', created_at: '2026-12-20T00:00:00Z' },
  ];
  const majors = (v) => Buffer.from(JSON.stringify(v));
  const at = (file) => ({
    s2: { 'api/catalog.json': catalogBytes('3.0.0'), 'release/api-majors.json': file },
    s1: { 'api/catalog.json': catalogBytes('3.0.0') },
  });
  const found = () => cuts.map((cut) => ({ cut, version: cut.name, api_version: '3.0.0' }));
  const good = majors({ format: 'carbon-release-api-majors/1', api_majors: [3, 4] });
  const index = releasesIndex(await releaseDetails(fakeClient(cuts, at(good), {}), TOOLS, found()));
  assert.deepEqual(index.releases.map((r) => r.api_majors), [[3, 4], null]);

  for (const bad of [
    { format: 'other/1', api_majors: [3, 4] },
    { format: 'carbon-release-api-majors/1', api_majors: ['3'] },
    { format: 'carbon-release-api-majors/1', api_majors: [4, 5] },
  ]) {
    await assert.rejects(
      releaseDetails(fakeClient(cuts, at(majors(bad)), {}), TOOLS, found()),
      /release cut 3\.1\.0: release\/api-majors\.json/,
    );
  }
});

test('release notes group the intents, without their lane prefix', () => {
  assert.equal(releaseNotes([]), '');
  assert.equal(
    releaseNotes([{ group: 'docs', intent: 'lane x/y: docs: d' }, { group: 'weird', intent: 'o' }]),
    '### docs\n\n- docs: d\n\n### other\n\n- o\n',
  );
});

test('two release cuts of one version fail the index', () => {
  const f = (name) => ({ cut: { name }, version: '1.0.0' });
  assert.throws(() => releasesIndex([f('1.0.0'), f('v1.0.0')]), /two release cuts name carbon 1.0.0/);
});

import { publishedCatalog } from './sync-cli.mjs';

const generated = () => {
  const c = apiCatalog(fixture(), specRoles(CH8));
  return { ...c, server: { name: 'carbon-scm-spec' } };
};

test('the site publishes the catalog generated from the specification (ADR-0009, Update of 2026-12-20, second)', () => {
  const spec = { catalog: generated(), problems: [] };
  const cli = { ...fixture(), server: { name: 'captured', version: '9' } };
  const out = publishedCatalog(spec, cli, specRoles(CH8));
  assert.equal(out.server.name, 'carbon-scm-spec');
  assert.equal(out.catalog_sha256, spec.catalog.catalog_sha256);
});

test('the site refuses a specification that states no catalog, naming its problems', () => {
  assert.throws(
    () => publishedCatalog({ catalog: null, problems: ['lanes.land: no block'] }, fixture(), specRoles(CH8)),
    /the specification states no catalog:\n- lanes\.land: no block/,
  );
});

test('the site refuses when the CLI carries a catalog other than the specification\'s', () => {
  const cli = fixture();
  cli.tools = cli.tools.map((t) => (t.name === 'lanes.land' ? { ...t, description: 'changed in Forge only' } : t));
  assert.throws(
    () => publishedCatalog({ catalog: generated(), problems: [] }, cli, specRoles(CH8)),
    /api\/catalog\.json on the trunk of repos\/carbon-cli is [0-9a-f]{12}, but the specification's catalog is [0-9a-f]{12}: land the generated catalog on the CLI/,
  );
});

test('the site refuses when the CLI names no API version, or one newer than the specification', () => {
  for (const [api_version, named] of [['1.0.1', '1\\.0\\.1'], [null, 'none']]) {
    assert.throws(
      () => publishedCatalog({ catalog: generated(), problems: [] }, { ...fixture(), api_version }, specRoles(CH8)),
      new RegExp(`api/catalog\\.json on the trunk of repos/carbon-cli names API ${named}, but the specification states 1\\.0\\.0`),
    );
  }
});

// zaru ITEM-1772: the specification moves first and the CLI follows, so a gap
// between them is ordinary. It stopped every deploy, and with it the release
// index, whatever had been released.
test('a specification ahead of the CLI does not stop the site: it publishes the version the CLI carries', () => {
  const roles = specRoles(`${CH8}\n| viewer | a later read: \`trees.later\` |`);
  const ahead = { ...generated(), api_version: '1.1.0' };
  const out = publishedCatalog({ catalog: ahead, problems: [] }, fixture(), roles);
  assert.equal(out.api_version, '1.0.0');
  assert.equal(out.catalog_sha256, apiCatalog(fixture(), specRoles(CH8)).catalog_sha256);
});

