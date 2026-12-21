// Tests for the published catalog's drift check, scripts/catalog-drift.mjs.
// Run: npm test (node --test). No network: the versions here are fixtures.
import assert from 'node:assert/strict';
import test from 'node:test';

import { catalogDrift } from './catalog-drift.mjs';
import { servedApiVersion } from './sync-spec.mjs';

const server = '100monkeys-ai.carbonforge.dev';

test('a trunk catalog at 1.10.0 against a server speaking 1.14.0 is drift, naming both versions and the fix', () => {
  const msg = catalogDrift({ served: '1.14.0', published: '1.10.0', server });
  assert.match(msg, /speaks Carbon MCP API 1\.14\.0/);
  assert.match(msg, /api\/catalog\.json on the trunk of repos\/carbon-cli is 1\.10\.0/);
  assert.match(msg, /the specification's `carbon-api` block in chapter 8\.2/);
  assert.match(msg, /spec-catalog\.mjs/);
  assert.match(msg, new RegExp(server.replace(/\./g, '\\.')));
});

test('a trunk catalog at the version the server speaks is no drift', () => {
  assert.equal(catalogDrift({ served: '1.14.0', published: '1.14.0', server }), null);
});

test('a trunk catalog ahead of the server is drift too: the site would publish an API no server speaks', () => {
  const msg = catalogDrift({ served: '1.14.0', published: '1.15.0', server });
  assert.match(msg, /1\.15\.0/);
  assert.match(msg, /ahead of/);
});

test('a server that names no API version, or a catalog with none, is a failure, never a pass', () => {
  assert.match(catalogDrift({ served: undefined, published: '1.14.0', server }), /names no Carbon MCP API version/);
  assert.match(catalogDrift({ served: undefined, published: '1.14.0', server }), /_meta\["carbon-scm\.com\/api"\]/);
  assert.match(catalogDrift({ served: '1.14.0', published: null, server }), /names no api_version/);
});

// carbon-scm ADR-0009, Update of 2026-12-20 (zaru ITEM-1058): serverInfo is the
// server's own name and version; the Carbon MCP API version it implements is
// its initialize result's _meta["carbon-scm.com/api"].
test('the API version a server implements is its initialize _meta["carbon-scm.com/api"], never its serverInfo.version', () => {
  assert.equal(
    servedApiVersion({ serverInfo: { name: 'carbon-forge', version: '1.0.0' }, _meta: { 'carbon-scm.com/api': '4.0.0' } }),
    '4.0.0',
  );
  assert.equal(servedApiVersion({ serverInfo: { name: 'old', version: '4.0.0' } }), null);
  assert.equal(servedApiVersion(null), null);
});
