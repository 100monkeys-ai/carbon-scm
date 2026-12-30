// Tests for the specification's catalog generator, scripts/spec-catalog.mjs,
// and the one-time bootstrap that writes tool sections,
// scripts/spec-tools-bootstrap.mjs (carbon-scm ADR-0009, Update of
// 2026-12-20, second; zaru ITEM-1057). Run: npm test. No network.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { generateCatalog, specPages } from './spec-catalog.mjs';
import { toolSection } from './spec-tools-bootstrap.mjs';
import { canonicalPretty, surfaceHash } from './sync-cli.mjs';
import { SPEC_SOURCE } from './sync-spec.mjs';

const CH8 = [
  '## 8.2 The SCM tools and their roles',
  '',
  '| Role | SCM tools |',
  '| --- | --- |',
  '| viewer | every read: `trees.get`, `seats.list` |',
  '| editor | every write: `lanes.land` |',
  '',
  '```carbon-api',
  '{ "api_version": "4.0.0", "protocol_version": "2025-11-25" }',
  '```',
].join('\n');

const catalog = () => ({
  format: 'carbon-mcp-catalog/1',
  api_version: '4.0.0',
  protocol_version: '2025-11-25',
  server: { name: 'carbon-forge', version: '1.0.0' },
  prompts: [],
  resources: { resources: [], templates: [] },
  tools: [
    {
      name: 'lanes.land',
      description: 'Land a lane. Refused when it conflicts.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          label: { type: 'string', minLength: 1, maxLength: 200, description: 'The lane.' },
          dry_run: { type: 'boolean', default: false },
          mode: { enum: ['patch', 'replace'] },
        },
        required: ['label'],
      },
      annotations: { destructiveHint: false },
    },
    {
      name: 'seats.list',
      description: 'List seats.',
      inputSchema: {
        type: 'object',
        properties: { include_retired: { type: 'boolean' }, labels: { type: 'array', items: { type: 'string' } } },
      },
      annotations: { readOnlyHint: true },
    },
    {
      name: 'trees.get',
      description: 'Read a tree.',
      inputSchema: { type: 'object', properties: { path_or_id: { type: 'string' } }, required: ['path_or_id'] },
    },
  ],
});

const spec = (tools = catalog().tools, extra = '') => [
  { path: 'spec/identity-tokens-and-reach', markdown: CH8 },
  { path: 'spec/lanes', markdown: `# Lanes\n\n${tools.map((t) => toolSection(t)).join('\n\n')}\n${extra}` },
];

test('the round trip: sections written from a catalog generate that catalog, hash and bytes', () => {
  const want = catalog();
  const { catalog: got, problems } = generateCatalog(spec());
  assert.deepEqual(problems, []);
  assert.equal(got.catalog_sha256, surfaceHash(want));
  assert.deepEqual(got.tools, [...want.tools].sort((a, b) => (a.name < b.name ? -1 : 1)));
  assert.equal(got.format, 'carbon-mcp-catalog/1');
  assert.equal(got.api_version, '4.0.0');
  assert.equal(got.protocol_version, '2025-11-25');
  assert.deepEqual(got.server, { name: 'carbon-scm-spec' });
  assert.deepEqual(got.resources, { resources: [], templates: [] });
  assert.deepEqual(got.prompts, []);
  assert.equal(canonicalPretty(got), canonicalPretty(generateCatalog(spec([...want.tools].reverse())).catalog));
});

test('a section carries the description, the argument table and the normative block', () => {
  const md = toolSection(catalog().tools[0]);
  assert.match(md, /^#### `lanes\.land`\n/);
  assert.match(md, /\nLand a lane\. Refused when it conflicts\.\n/);
  assert.match(md, /\| Argument \| Type \| Required \| Default \| Meaning \|/);
  // Each argument's meaning is its schema description, so the table says what the
  // prose tables it replaces said.
  assert.match(md, /\| `label` \| string \| yes \| — \| The lane\. \|/);
  assert.match(md, /\| `dry_run` \| boolean \| no \| `false` \| {2}\|/);
  assert.match(md, /\| `dry_run` \| boolean \| no \| `false` \|/);
  assert.match(md, /```carbon-tool\n\{/);
});

test('a tool the role table names with no block is refused, naming it', () => {
  const { catalog: got, problems } = generateCatalog(spec(catalog().tools.slice(0, 2)));
  assert.equal(got, null);
  assert.ok(problems.some((p) => p.includes('trees.get') && p.includes('no `carbon-tool` block')), problems.join('\n'));
});

test('a block for a tool the role table does not name is refused, naming it', () => {
  const stray = { name: 'pages.create', description: 'Not SCM.', inputSchema: { type: 'object' } };
  const { catalog: got, problems } = generateCatalog(spec([...catalog().tools, stray]));
  assert.equal(got, null);
  assert.ok(problems.some((p) => p.includes('pages.create') && p.includes('not in the role table')), problems.join('\n'));
});

test('two blocks for one tool are refused', () => {
  const tools = catalog().tools;
  const { catalog: got, problems } = generateCatalog(spec([...tools, tools[2]]));
  assert.equal(got, null);
  assert.ok(problems.some((p) => p.includes('trees.get') && p.includes('two')), problems.join('\n'));
});

test('a table that disagrees with its block is refused, naming the tool and the argument', () => {
  const md = toolSection(catalog().tools[0])
    .replace('| `label` | string | yes |', '| `label` | string | no |')
    .replace('| `dry_run` | boolean |', '| `dry_run` | string |')
    .replace(/\| `mode` \|[^\n]*\n/, '');
  const pages = [
    { path: 'spec/identity-tokens-and-reach', markdown: CH8 },
    { path: 'spec/lanes', markdown: [md, toolSection(catalog().tools[1]), toolSection(catalog().tools[2])].join('\n\n') },
  ];
  const { catalog: got, problems } = generateCatalog(pages);
  assert.equal(got, null);
  const all = problems.join('\n');
  assert.match(all, /lanes\.land: `label` is required by the block, but the table says no/);
  assert.match(all, /lanes\.land: `dry_run` is boolean in the block, but the table says string/);
  assert.match(all, /lanes\.land: `mode` is in the block, but not in the table/);
});

test('a specification without its carbon-api block is refused', () => {
  const pages = spec();
  pages[0] = { ...pages[0], markdown: CH8.replace(/```carbon-api[\s\S]*?```/, '') };
  const { catalog: got, problems } = generateCatalog(pages);
  assert.equal(got, null);
  assert.ok(problems.some((p) => p.includes('carbon-api')), problems.join('\n'));
});

test('a table as the page store saves it, with Markdown escapes, agrees with its block', () => {
  const tool = {
    name: 'trees.get',
    description: 'Read a tree.',
    inputSchema: {
      type: 'object',
      properties: { path_or_id: { type: 'string' }, only_paths: { type: 'array', items: { type: 'string' } } },
      required: ['path_or_id'],
    },
  };
  // The store escapes brackets and underscores in table cells when it saves a page.
  const md = toolSection(tool).replace('| `only_paths` | string[] |', '| `only_paths` | string\\[\\] |');
  assert.match(md, /string\\\[\\\]/);
  const pages = [
    { path: 'spec/identity-tokens-and-reach', markdown: CH8 },
    {
      path: 'spec/lanes',
      markdown: [md, toolSection(catalog().tools[0]), toolSection(catalog().tools[1])].join('\n\n'),
    },
  ];
  assert.deepEqual(generateCatalog(pages).problems, []);
});

/** An MCP client that answers pages.read with `answer(args)` and keeps what it was asked. */
const reader = (answer = ({ pathOrId }) => ({ path: pathOrId, body_md: `# ${pathOrId}` })) => {
  const asked = [];
  return {
    asked,
    callTool: async (name, args) => {
      asked.push({ name, args });
      return answer(args);
    },
  };
};

test('with a lane, every page of the specification is read through it', async () => {
  const client = reader();
  const pages = await specPages(client, 'pages_read', 'spec/next');
  assert.deepEqual(client.asked.map((a) => a.args.pathOrId), SPEC_SOURCE.pages);
  for (const { name, args } of client.asked) {
    assert.equal(name, 'pages_read');
    assert.equal(args.lane, 'spec/next', args.pathOrId);
    assert.equal(args.workspace, SPEC_SOURCE.workspace);
  }
  assert.deepEqual(pages[0], { path: SPEC_SOURCE.pages[0], markdown: `# ${SPEC_SOURCE.pages[0]}` });
});

test('without a lane, the trunk is read and no lane is named', async () => {
  const client = reader();
  await specPages(client);
  assert.equal(client.asked.length, SPEC_SOURCE.pages.length);
  for (const { args } of client.asked) assert.ok(!('lane' in args), args.pathOrId);
});

test('a page in conflict on the lane is refused, naming the page and the lane', async () => {
  const client = reader(({ pathOrId, lane }) => ({ path: pathOrId, lane: { label: lane }, conflict: { conflicts: [] } }));
  await assert.rejects(specPages(client, 'pages.read', 'spec/next'), (err) => {
    assert.ok(err.message.includes(SPEC_SOURCE.pages[0]) && err.message.includes('spec/next'), err.message);
    assert.match(err.message, /conflict/);
    return true;
  });
});

/** The script as a program, over a folder that holds `pages`. */
const run = (pages, ...args) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'spec-catalog-'));
  try {
    pages.forEach((p, i) => fs.writeFileSync(path.join(dir, `${i}.md`), p.markdown));
    const script = path.join(path.dirname(fileURLToPath(import.meta.url)), 'spec-catalog.mjs');
    return spawnSync(process.execPath, [script, '--from', dir, ...args], { encoding: 'utf8' });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};

test('the program prints the file alone on stdout, and its hashes and size on stderr', () => {
  const want = canonicalPretty(generateCatalog(spec()).catalog);
  const got = run(spec());
  assert.equal(got.status, 0, got.stderr);
  assert.equal(got.stdout, want);
  assert.ok(got.stderr.includes(`catalog_sha256 ${surfaceHash(catalog())}`), got.stderr);
  assert.ok(got.stderr.includes(`file sha256 ${crypto.createHash('sha256').update(want).digest('hex')}`), got.stderr);
  assert.ok(got.stderr.includes(`${Buffer.byteLength(want)} bytes`), got.stderr);
});

test('a refused specification fails the program, which lists every problem and prints no catalog', () => {
  const got = run(spec(catalog().tools.slice(0, 1)));
  assert.equal(got.status, 1);
  assert.equal(got.stdout, '');
  assert.match(got.stderr, /- seats\.list: named in the role table/);
  assert.match(got.stderr, /- trees\.get: named in the role table/);
});

test('--lane without a lane, or beside --from, is refused and never reads the trunk instead', () => {
  for (const args of [['--lane'], ['--lane', ''], ['--lane', 'spec/next']]) {
    const got = run(spec(), ...args);
    assert.equal(got.status, 1, args.join(' '));
    assert.equal(got.stdout, '');
    assert.match(got.stderr, /--lane/);
  }
});

test('a long enum reads as its size in the table, and the block keeps every value', () => {
  const values = Array.from({ length: 20 }, (_, i) => `event.${i}`);
  const tool = {
    name: 'trees.get',
    description: 'Read a tree.',
    inputSchema: {
      type: 'object',
      properties: { path_or_id: { type: 'string' }, events: { type: 'array', items: { enum: values } } },
      required: ['path_or_id'],
    },
  };
  const md = toolSection(tool);
  assert.match(md, /\| `events` \| one of 20 values\[\] \| no \|/);
  assert.match(md, /"event\.19"/);
  const pages = [
    { path: 'spec/identity-tokens-and-reach', markdown: CH8 },
    { path: 'spec/lanes', markdown: [md, toolSection(catalog().tools[0]), toolSection(catalog().tools[1])].join('\n\n') },
  ];
  assert.deepEqual(generateCatalog(pages).problems, []);
});

