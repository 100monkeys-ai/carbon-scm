#!/usr/bin/env node
/**
 * Build-time projection of the `carbon` CLI's documentation and of the Carbon
 * MCP API catalog (ADR-0001 D3, ADR-0004 D6).
 *
 * Both live in the code tree `repos/carbon-cli` of the `carbon-scm` workspace,
 * beside the code they describe:
 *
 *   docs/*.md, docs/meta.json   the CLI guide; docs/reference.md is generated
 *                               from the CLI's own parser (`carbon reference`)
 *   api/catalog.json            the canonical Carbon MCP API catalog
 *                               (`carbon api catalog`), checked by the CLI's tests
 *
 * This script reads them from the tree's trunk over MCP (trees.get, blobs.get),
 * checks every blob against its SHA-256 and the catalog against its
 * catalog_sha256, and writes:
 *
 *   content/docs/cli/*            the guide, links rewritten to /docs/cli/<page>
 *   content/docs/api/*            the API reference, one page per tool family
 *   public/api/carbon-mcp-api.json            the catalog, byte for byte
 *   public/api/carbon-mcp-api-<version>.json  the same, when it carries an api_version,
 *                               and the catalog of every Carbon MCP API version a
 *                               release cut carries, read at the newest such cut
 *                               (ADR-0004 D5, D6: one file in the tree; the CLI's
 *                               version and the API version are separate)
 *
 * A tool is marked as part of the Carbon SCM specification when chapter 8's
 * role table names it; that chapter is read from content/spec/, so run
 * sync-spec first (`npm run sync` does both). Nothing it writes is committed:
 * see .gitignore. Any failure exits non-zero with nothing written.
 *
 * Environment: CARBON_MCP_URL or CARBON_SERVER, and CARBON_TOKEN, as sync-spec;
 * CARBON_CLI_LANE reads the tree through a lane instead of the trunk (to
 * preview a change before it lands).
 */
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { McpClient, SPEC_SOURCE, escapeAngles, withRetries } from './sync-spec.mjs';

export const CLI_SOURCE = { tree: 'repos/carbon-cli', docs: 'docs/', catalog: 'api/catalog.json' };
const DEFAULT_MCP_URL = 'https://100monkeys-ai.carbonforge.dev/api/mcp';
const SPEC_CH8 = 'content/spec/identity-tokens-and-reach.md';
const FORMAT = 'carbon-mcp-catalog/1';
const MIRROR = 'https://github.com/100monkeys-ai/carbon-cli';

// ---------------------------------------------------------------------------
// The catalog's canonical hash (the same rule as the CLI's src/catalog.rs).
// ---------------------------------------------------------------------------

export function canonicalCompact(v) {
  if (Array.isArray(v)) return `[${v.map(canonicalCompact).join(',')}]`;
  if (v && typeof v === 'object') {
    const keys = Object.keys(v).sort((a, b) => (Buffer.from(a) < Buffer.from(b) ? -1 : a === b ? 0 : 1));
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalCompact(v[k])}`).join(',')}}`;
  }
  return JSON.stringify(v);
}

export function surfaceHash(catalog) {
  const surface = {
    prompts: catalog.prompts ?? [],
    resources: catalog.resources ?? {},
    tools: catalog.tools ?? [],
  };
  return crypto.createHash('sha256').update(canonicalCompact(surface)).digest('hex');
}

export function checkCatalog(catalog) {
  if (catalog?.format !== FORMAT) throw new Error(`api/catalog.json: format is ${catalog?.format}, not ${FORMAT}`);
  const want = surfaceHash(catalog);
  if (catalog.catalog_sha256 !== want) {
    throw new Error(`api/catalog.json: catalog_sha256 ${catalog.catalog_sha256} does not match its surface (${want})`);
  }
}

// ---------------------------------------------------------------------------
// The guide.
// ---------------------------------------------------------------------------

function splitFrontMatter(text) {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!m) throw new Error('no front matter');
  return { front: m[1], body: text.slice(m[0].length) };
}

/** `](install.md#x)` -> `](/docs/cli/install#x)`; `index.md` -> `/docs/cli`. */
export function rewriteGuideLinks(md) {
  return md.replace(/\]\(([a-z0-9-]+)\.md(#[^)]*)?\)/g, (_, page, hash = '') =>
    `](${page === 'index' ? '/docs/cli' : `/docs/cli/${page}`}${hash})`,
  );
}

export function transformGuide(file, text) {
  const { front, body } = splitFrontMatter(text.replace(/\r\n?/g, '\n'));
  if (!/^title: /m.test(front)) throw new Error(`docs/${file} has no title`);
  // The guide writes plain `key: value` lines, which GitHub shows as a table;
  // YAML would misread a value holding `: `, so every value is quoted here.
  const quoted = front
    .split('\n')
    .filter((l) => !/^\s*#/.test(l))
    .map((l) => {
      const m = /^([a-z_]+):\s*(.*)$/.exec(l);
      if (!m) throw new Error(`docs/${file}: front matter line ${JSON.stringify(l)} is not key: value`);
      return /^["']/.test(m[2]) ? l : `${m[1]}: ${JSON.stringify(m[2])}`;
    })
    .join('\n');
  return `---\n${quoted}\n---\n\n${escapeAngles(rewriteGuideLinks(body)).replace(/^\n+/, '').replace(/\s*$/, '\n')}`;
}

// ---------------------------------------------------------------------------
// The API reference.
// ---------------------------------------------------------------------------

/** tool name -> role, from the role table of spec chapter 8 (`| viewer | ... |`). */
export function specRoles(ch8) {
  const roles = new Map();
  for (const line of ch8.split('\n')) {
    const m = /^\|\s*(viewer|editor|admin)\s*\|(.*)\|\s*$/.exec(line);
    if (!m) continue;
    for (const t of m[2].matchAll(/`([a-z_]+\.[a-z_]+)`/g)) if (!roles.has(t[1])) roles.set(t[1], m[1]);
  }
  return roles;
}

const cell = (s) => escapeAngles(String(s ?? '').replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim());

function typeOf(s) {
  if (!s || typeof s !== 'object') return '';
  if (Array.isArray(s.enum)) return s.enum.map((e) => `\`${JSON.stringify(e)}\``).join(' \\| ');
  if (s.const !== undefined) return `\`${JSON.stringify(s.const)}\``;
  const alts = s.anyOf ?? s.oneOf;
  if (Array.isArray(alts)) return alts.map(typeOf).filter(Boolean).join(' \\| ');
  let t = Array.isArray(s.type) ? s.type.join(' \\| ') : s.type ?? '';
  if (t === 'array' && s.items) t = `${typeOf(s.items) || 'any'}[]`;
  return t;
}

function limits(s) {
  const out = [];
  if (s.minLength !== undefined || s.maxLength !== undefined) out.push(`length ${s.minLength ?? 0}–${s.maxLength ?? '∞'}`);
  if (s.minimum !== undefined || s.maximum !== undefined) out.push(`${s.minimum ?? '−∞'} to ${s.maximum ?? '∞'}`);
  if (s.exclusiveMinimum !== undefined) out.push(`> ${s.exclusiveMinimum}`);
  if (s.minItems !== undefined || s.maxItems !== undefined) out.push(`${s.minItems ?? 0}–${s.maxItems ?? '∞'} items`);
  if (s.pattern) out.push(`pattern \`${s.pattern}\``);
  if (s.default !== undefined) out.push(`default \`${JSON.stringify(s.default)}\``);
  return out.join('; ');
}

/** Rows for every property, nested objects and arrays of objects flattened to `a.b` / `a[].b`, three levels deep. */
export function argumentRows(schema, prefix = '', depth = 0) {
  const rows = [];
  const props = schema?.properties ?? {};
  const required = new Set(schema?.required ?? []);
  for (const name of Object.keys(props).sort()) {
    const p = props[name] ?? {};
    const full = prefix + name;
    rows.push({ name: full, type: typeOf(p), required: required.has(name), limits: limits(p), description: p.description ?? '' });
    if (depth < 2) {
      if (p.properties) rows.push(...argumentRows(p, `${full}.`, depth + 1));
      else if (p.items?.properties) rows.push(...argumentRows(p.items, `${full}[].`, depth + 1));
    }
  }
  return rows;
}

const familyOf = (name) => name.split(/[._]/)[0];

function toolSection(tool, roles) {
  const role = roles.get(tool.name);
  const out = [`## \`${tool.name}\``, ''];
  out.push(role ? `*Carbon SCM specification, chapter 8 · role: ${role}*` : '*Carbon Forge*', '');
  if (tool.description) out.push(escapeAngles(tool.description.trim()), '');
  const rows = argumentRows(tool.inputSchema);
  if (rows.length) {
    out.push('| Argument | Type | Required | Constraints | Description |', '| --- | --- | --- | --- | --- |');
    for (const r of rows) {
      out.push(`| \`${r.name}\` | ${r.type || '—'} | ${r.required ? 'yes' : ''} | ${cell(r.limits)} | ${cell(r.description)} |`);
    }
    out.push('');
  } else {
    out.push('No arguments.', '');
  }
  return out.join('\n');
}

const yaml = (s) => JSON.stringify(s);

export function apiPages(catalog, roles, released = []) {
  const families = new Map();
  for (const t of catalog.tools) {
    const f = familyOf(t.name);
    if (!families.has(f)) families.set(f, []);
    families.get(f).push(t);
  }
  const names = [...families.keys()].sort();
  const inSpec = catalog.tools.filter((t) => roles.has(t.name)).length;
  const version = catalog.api_version
    ? `Carbon MCP API **${catalog.api_version}**`
    : `The server advertised no Carbon MCP API version yet (it reports build \`${catalog.server?.version ?? '?'}\`); this catalog becomes version 1.0.0 when Carbon Forge advertises it (ADR-0004).`;
  const files = [];
  const index = [
    '---',
    `title: ${yaml('MCP API reference')}`,
    `description: ${yaml(`Every tool of the Carbon MCP API: ${catalog.tools.length} tools in ${names.length} families, generated from the canonical catalog.`)}`,
    '---',
    '',
    `The Carbon MCP API is the tool catalog a Carbon SCM server serves at its MCP endpoint (Streamable HTTP, protocol \`${catalog.protocol_version}\`). These pages are generated from the canonical catalog that the \`carbon\` CLI carries in its tree. That catalog is the one source.`,
    '',
    `- **Version:** ${version}`,
    `- **Catalog:** [\`/api/carbon-mcp-api.json\`](/api/carbon-mcp-api.json) (\`${FORMAT}\`), \`catalog_sha256\` \`${catalog.catalog_sha256}\``,
    released.length
      ? `- **Released versions:** ${released.map((r) => `[${r.version}](/api/carbon-mcp-api-${r.version}.json)`).join(', ')}, each the catalog the newest CLI release cut carrying it sealed.`
      : '- **Released versions:** none yet. Each Carbon MCP API version a CLI release carries will be served at `/api/carbon-mcp-api-X.Y.Z.json`.',
    `- **Source:** [\`api/catalog.json\`](${MIRROR}/blob/main/api/catalog.json) in \`repos/carbon-cli\`, captured with \`carbon api catalog\`; see [The API catalog](/docs/cli/api-catalog) for its canonical form and hash.`,
    `- **Tools:** ${catalog.tools.length}. ${inSpec} are defined by the [Carbon SCM specification](/spec/identity-tokens-and-reach) (chapter 8 assigns each a role) and are what any conforming server serves. The rest are Carbon Forge's own (pages, atoms, search, knowledge graph and more).`,
    '',
    'Check a server against this catalog:',
    '',
    '```sh',
    'curl -sO https://carbon-scm.com/api/carbon-mcp-api.json',
    'carbon api verify carbon-mcp-api.json   # offline: canonical form, hash, version',
    'carbon api diff carbon-mcp-api.json     # against your server: + added, - removed, ~ changed',
    '```',
    '',
    '| Family | Tools | In the specification |',
    '| --- | --- | --- |',
    ...names.map((f) => {
      const ts = families.get(f);
      const n = ts.filter((t) => roles.has(t.name)).length;
      return `| [\`${f}\`](/docs/api/${f}) | ${ts.length} | ${n === ts.length ? 'all' : n === 0 ? '—' : `${n} of ${ts.length}`} |`;
    }),
    '',
  ];
  if ((catalog.resources?.templates ?? []).length || (catalog.resources?.resources ?? []).length) {
    index.push('## Resources', '', '| URI | Name | Description |', '| --- | --- | --- |');
    for (const r of [...(catalog.resources.resources ?? []), ...(catalog.resources.templates ?? [])]) {
      index.push(`| \`${r.uri ?? r.uriTemplate}\` | ${cell(r.name)} | ${cell(r.description)} |`);
    }
    index.push('');
  }
  if ((catalog.prompts ?? []).length) {
    index.push('## Prompts', '', '| Prompt | Arguments | Description |', '| --- | --- | --- |');
    for (const p of catalog.prompts) {
      const args = (p.arguments ?? []).map((a) => `\`${a.name}\`${a.required ? '' : '?'}`).join(', ');
      index.push(`| \`${p.name}\` | ${args || '—'} | ${cell(p.description)} |`);
    }
    index.push('');
  }
  files.push({ file: 'index.md', content: index.join('\n') });
  for (const f of names) {
    const ts = families.get(f);
    const n = ts.filter((t) => roles.has(t.name)).length;
    const page = [
      '---',
      `title: ${yaml(`${f}.*`)}`,
      `description: ${yaml(`${ts.length} tool${ts.length === 1 ? '' : 's'}: ${ts.map((t) => t.name).join(', ')}.`.slice(0, 240))}`,
      '---',
      '',
      n ? `${n} of these ${ts.length} tools are defined by the Carbon SCM specification.` : 'These tools are Carbon Forge\'s own; the Carbon SCM specification does not define them.',
      '',
      ...ts.map((t) => toolSection(t, roles)),
    ];
    files.push({ file: `${f}.md`, content: page.join('\n') });
  }
  files.push({ file: 'meta.json', content: JSON.stringify({ title: 'MCP API', pages: ['index', ...names] }, null, 2) + '\n' });
  return files;
}

// ---------------------------------------------------------------------------
// Reading the tree.
// ---------------------------------------------------------------------------

async function toolName(client, want) {
  let cursor;
  const names = new Set();
  do {
    const r = await client.request('tools/list', cursor ? { cursor } : {});
    for (const t of r?.tools ?? []) names.add(t?.name);
    cursor = r?.nextCursor;
  } while (cursor);
  return Object.fromEntries(
    want.map((w) => {
      const n = [w, w.replace('.', '_')].find((c) => names.has(c));
      if (!n) throw new Error(`tools/list: the token is not offered ${w}`);
      return [w, n];
    }),
  );
}

export const RELEASE_CUT = /^v(\d+\.\d+\.\d+)$/;

/** Every cut of the workspace, newest first. */
async function allCuts(client, tools) {
  const out = [];
  let offset = 0;
  for (;;) {
    const r = await withRetries('cuts.list', () =>
      client.callTool(tools['cuts.list'], {
        offset,
        limit: 200,
        workspace: SPEC_SOURCE.workspace,
        instance: SPEC_SOURCE.instance,
      }),
    );
    out.push(...(r.cuts ?? []));
    if (r.next_offset == null) return out;
    offset = r.next_offset;
  }
}

/**
 * The catalog of every Carbon MCP API version a release cut carries:
 * [{ version, bytes }], one per api_version, read at the newest release cut
 * that carries it. The CLI's version (the cut's name) and the API version are
 * separate (ADR-0004 D4, revised), so many release cuts may carry one API
 * version; they must agree on its hash. A release cut whose catalog is missing
 * or broken fails the sync.
 */
export async function releasedCatalogs(client, tools, pattern = RELEASE_CUT) {
  const byVersion = new Map();
  for (const cut of await allCuts(client, tools)) {
    if (!pattern.exec(cut.name ?? '')) continue;
    const { entries: es } = await entries(client, tools, 'api/', { snapshot_id: cut.snapshot_id });
    const e = es.find((x) => x.path === CLI_SOURCE.catalog);
    if (!e) throw new Error(`release cut ${cut.name} holds no ${CLI_SOURCE.catalog}`);
    const bytes = await blob(client, tools, e);
    const catalog = JSON.parse(bytes.toString('utf8'));
    checkCatalog(catalog);
    const version = catalog.api_version;
    if (!version) continue;
    const seen = byVersion.get(version);
    if (!seen) {
      byVersion.set(version, { version, bytes, sha: catalog.catalog_sha256, cut: cut.name });
    } else if (seen.sha !== catalog.catalog_sha256) {
      throw new Error(
        `release cuts ${seen.cut} and ${cut.name} both carry Carbon MCP API ${version} with different catalogs; an API change needs a new API version`,
      );
    }
  }
  return [...byVersion.values()];
}

async function entries(client, tools, prefix, at = {}) {
  const out = [];
  let offset = 0;
  for (;;) {
    const r = await withRetries(`trees.get ${prefix}`, () =>
      client.callTool(tools['trees.get'], {
        path_or_id: CLI_SOURCE.tree,
        path_prefix: prefix.replace(/\/$/, ''),
        ...(at.snapshot_id ? at : process.env.CARBON_CLI_LANE ? { lane: process.env.CARBON_CLI_LANE } : {}),
        offset,
        limit: 500,
        workspace: SPEC_SOURCE.workspace,
        instance: SPEC_SOURCE.instance,
      }),
    );
    out.push(...(r.entries ?? []).filter((e) => e.path.startsWith(prefix)));
    if (r.next_offset == null) return { entries: out, revision: r.revision_id ?? r.current_revision_id };
    offset = r.next_offset;
  }
}

async function blob(client, tools, entry) {
  const parts = [];
  let offset = 0;
  const size = entry.size ?? entry.byte_size;
  do {
    const r = await withRetries(`blobs.get ${entry.path}`, () =>
      client.callTool(tools['blobs.get'], {
        sha256: entry.sha256,
        offset,
        length: 4 * 1024 * 1024,
        workspace: SPEC_SOURCE.workspace,
        instance: SPEC_SOURCE.instance,
      }),
    );
    const buf = Buffer.from(r.content_base64 ?? '', 'base64');
    if (!buf.length) break;
    parts.push(buf);
    offset += buf.length;
  } while (size != null && offset < size);
  const bytes = Buffer.concat(parts);
  const got = crypto.createHash('sha256').update(bytes).digest('hex');
  if (got !== entry.sha256) throw new Error(`${entry.path}: blob hashes to ${got}, not ${entry.sha256}`);
  return bytes;
}

async function main() {
  const url = process.env.CARBON_MCP_URL || process.env.CARBON_SERVER || DEFAULT_MCP_URL;
  const token = process.env.CARBON_TOKEN || '';
  const root = process.cwd();
  const ch8 = await fs.readFile(path.join(root, SPEC_CH8), 'utf8').catch(() => {
    throw new Error(`${SPEC_CH8} is missing: run sync-spec first (npm run sync)`);
  });
  const roles = specRoles(ch8);
  if (roles.size < 20) throw new Error(`${SPEC_CH8}: found only ${roles.size} tools in the role table`);

  console.log(`sync-cli: reading ${CLI_SOURCE.tree} from ${new URL(url).host}${token ? '' : ' (no CARBON_TOKEN set)'}`);
  const client = new McpClient(url, token);
  await withRetries('initialize', () => client.initialize());
  const tools = await withRetries('tools/list', () => toolName(client, ['trees.get', 'blobs.get', 'cuts.list']));

  const docs = await entries(client, tools, CLI_SOURCE.docs);
  const api = await entries(client, tools, 'api/');
  const catEntry = api.entries.find((e) => e.path === CLI_SOURCE.catalog);
  if (!catEntry) throw new Error(`${CLI_SOURCE.tree} has no ${CLI_SOURCE.catalog}`);
  const catBytes = await blob(client, tools, catEntry);
  const catalog = JSON.parse(catBytes.toString('utf8'));
  checkCatalog(catalog);

  const released = await releasedCatalogs(client, tools);

  const guide = [];
  let meta = null;
  for (const e of docs.entries) {
    const name = e.path.slice(CLI_SOURCE.docs.length);
    if (name.includes('/')) continue;
    const text = (await blob(client, tools, e)).toString('utf8');
    if (name === 'meta.json') meta = JSON.parse(text);
    else if (name.endsWith('.md')) guide.push({ file: name, content: transformGuide(name, text) });
  }
  if (!meta || !Array.isArray(meta.pages)) throw new Error('docs/meta.json is missing or has no pages');
  for (const p of meta.pages) {
    if (!guide.some((g) => g.file === `${p}.md`)) throw new Error(`docs/meta.json lists ${p}, which docs/ does not hold`);
  }
  guide.push({ file: 'meta.json', content: JSON.stringify({ title: 'carbon CLI', pages: meta.pages }, null, 2) + '\n' });

  const writes = [
    ...guide.map((g) => ({ target: `content/docs/cli/${g.file}`, content: g.content })),
    ...apiPages(catalog, roles, released).map((f) => ({ target: `content/docs/api/${f.file}`, content: f.content })),
    { target: 'public/api/carbon-mcp-api.json', content: catBytes },
  ];
  for (const r of released) writes.push({ target: `public/api/carbon-mcp-api-${r.version}.json`, content: r.bytes });
  if (catalog.api_version && !released.some((r) => r.version === catalog.api_version)) {
    writes.push({ target: `public/api/carbon-mcp-api-${catalog.api_version}.json`, content: catBytes });
  }

  // Everything was read and checked: only now is anything written.
  for (const dir of ['content/docs/cli', 'content/docs/api']) await fs.rm(path.join(root, dir), { recursive: true, force: true });
  let total = 0;
  for (const w of writes) {
    const target = path.join(root, w.target);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, w.content);
    total += Buffer.byteLength(w.content);
  }
  console.log(
    `sync-cli: ${released.length} released catalog(s); ${process.env.CARBON_CLI_LANE ? `lane ${process.env.CARBON_CLI_LANE}` : `trunk revision ${docs.revision}`}; ${guide.length - 1} guide pages, ${catalog.tools.length} tools (${[...roles.keys()].filter((n) => catalog.tools.some((t) => t.name === n)).length} in the specification), catalog ${catalog.catalog_sha256.slice(0, 12)}; wrote ${writes.length} files, ${total} bytes`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`sync-cli: FAILED: ${err?.message ?? err}. Nothing was written.`);
    process.exit(1);
  });
}

