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
 *   public/api/carbon-mcp-api.json            the Carbon MCP API catalog, as the
 *                               specification generates it (scripts/spec-catalog.mjs;
 *                               ADR-0009, Update of 2026-12-20, second) and the
 *                               CLI carries it in api/catalog.json. While the
 *                               specification states a newer API version than the
 *                               CLI carries, it is the CLI's; any other
 *                               difference fails the sync
 *   public/api/carbon-mcp-api-<version>.json  the same, when it carries an api_version,
 *                               and the catalog of every Carbon MCP API version a
 *                               release cut carries, read at the newest such cut
 *                               (ADR-0004 D5, D6: one file in the tree; the CLI's
 *                               version and the API version are separate)
 *   public/cli/releases.json    the release index (ADR-0004, Update 2026-12-19):
 *                               every release cut, newest first, with the CLI
 *                               version, the API version its catalog names, the
 *                               API MAJORs it accepts (its
 *                               release/api-majors.json) or null, its
 *                               date, its notes (cuts.notes from the release
 *                               before, on repos/carbon-cli), where its assets
 *                               download, and its CLI surface or null. `carbon
 *                               upgrade`, the version refusal and `carbon
 *                               changes` read it
 *   public/cli/surface-<version>.json   the cli-surface.json a release cut
 *                               carries, read at that cut (none before the
 *                               file existed: "not recorded")
 *
 * The Carbon MCP API is exactly the SCM tools: the tools the role table of
 * specification chapter 8.2 names (R8.3a), with no resource and no prompt
 * (ADR-0009 D1). Everything this script publishes is that subset of a catalog,
 * in the catalog's canonical form with its catalog_sha256 recomputed over the
 * subset (ADR-0009 D4), so a release cut whose catalog still holds a vendor's
 * tools (release cut v1.0.0 holds 177) publishes and compares as the API alone.
 * A catalog missing any tool the table names fails the sync. The table is read
 * from content/spec/, so run sync-spec first (`npm run sync` does both).
 * Nothing it writes is committed: see .gitignore. Any failure exits non-zero
 * with nothing written.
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

import { API_META_KEY, McpClient, SPEC_SOURCE, escapeAngles, failureLines, withRetries } from './sync-spec.mjs';

export const CLI_SOURCE = { tree: 'repos/carbon-cli', docs: 'docs/', catalog: 'api/catalog.json' };
const DEFAULT_MCP_URL = 'https://100monkeys-ai.carbonforge.dev/api/mcp';
const SPEC_CH8 = 'content/spec/identity-tokens-and-reach.md';
const FORMAT = 'carbon-mcp-catalog/1';
const MIRROR = 'https://github.com/100monkeys-ai/carbon-cli';
/** The `_meta` key a server marks each SCM tool with in tools/list (ADR-0009 D2). */
export { API_META_KEY };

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

/** A value with every object's keys sorted (by UTF-8 bytes), at every depth. */
export function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') {
    const keys = Object.keys(v).sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
    return Object.fromEntries(keys.map((k) => [k, sortKeys(v[k])]));
  }
  return v;
}

/** The bytes of a catalog file: sorted keys, two-space indent, one final newline (src/catalog.rs `pretty`). */
export const canonicalPretty = (v) => `${JSON.stringify(sortKeys(v), null, 2)}\n`;

/**
 * A tool as the API defines it: the server's API marker (`_meta["carbon-scm.com/api"]`,
 * ADR-0009 D2) names the version, and the version is not in the hash, so it is
 * dropped, with `_meta` itself when nothing else is left in it (src/catalog.rs `api_tool`).
 */
export function apiTool(tool) {
  const meta = tool?._meta;
  if (!meta || typeof meta !== 'object' || !(API_META_KEY in meta)) return tool;
  const { [API_META_KEY]: _marker, ...restMeta } = meta;
  const { _meta: _dropped, ...rest } = tool;
  return Object.keys(restMeta).length ? { ...rest, _meta: restMeta } : rest;
}

/** Whether API version `a` is older than `b` (MAJOR.MINOR.PATCH). */
export function olderVersion(a, b) {
  const pa = String(a ?? '').split('.').map(Number);
  const pb = String(b ?? '').split('.').map(Number);
  if (pa.length !== 3 || pb.length !== 3 || [...pa, ...pb].some((n) => !Number.isInteger(n))) return false;
  for (let i = 0; i < 3; i += 1) if (pa[i] !== pb[i]) return pa[i] < pb[i];
  return false;
}

/**
 * The Carbon MCP API in a catalog: only the tools the role table names, no
 * resource, no prompt, catalog_sha256 recomputed, canonical form. Fails when
 * the catalog lacks any tool the table names, unless its api_version is
 * older than `current` (the trunk catalog's): the table is the newest
 * version's, and a tool a later MINOR version added is absent from an
 * earlier release's catalog (ADR-0010 D4: snapshots.prepare and
 * snapshots.approve joined at 1.2.0).
 */
export function apiCatalog(catalog, roles, current = null) {
  const names = new Set((catalog.tools ?? []).map((t) => t.name));
  const missing = [...roles.keys()].filter((n) => !names.has(n)).sort();
  if (missing.length && !(current && olderVersion(catalog.api_version, current))) {
    throw new Error(
      `the catalog lacks ${missing.length} of the ${roles.size} SCM tools specification chapter 8.2 names: ${missing.join(', ')}`,
    );
  }
  const tools = (catalog.tools ?? [])
    .filter((t) => roles.has(t.name))
    .map((t) => sortKeys(apiTool(t)))
    .sort((a, b) => Buffer.compare(Buffer.from(a.name), Buffer.from(b.name)));
  const out = {
    format: catalog.format,
    api_version: catalog.api_version ?? null,
    protocol_version: catalog.protocol_version ?? null,
    server: catalog.server ?? {},
    tools,
    resources: { resources: [], templates: [] },
    prompts: [],
  };
  out.catalog_sha256 = surfaceHash(out);
  return sortKeys(out);
}

/**
 * The catalog carbon-scm.com publishes: the one the specification generates
 * (scripts/spec-catalog.mjs; ADR-0009, Update of 2026-12-20, second), which
 * the CLI must carry as api/catalog.json (ADR-0004 D6). `spec` is
 * generateCatalog's answer, `cli` the CLI trunk's catalog.
 *
 * The specification moves first and the CLI follows. Until it does, the site
 * publishes the older version the CLI carries, which its own lane landed from
 * this generator, and the release index and the guide go on being published
 * (zaru ITEM-1772). Fails, writing nothing, when the specification states no
 * catalog, when the CLI names no API version or one the specification has not
 * reached, or when the two state one version with different tools.
 */
export function publishedCatalog(spec, cli, roles) {
  if (!spec?.catalog) throw new Error(`the specification states no catalog:\n- ${(spec?.problems ?? []).join('\n- ')}`);
  const generated = spec.catalog;
  const where = `${CLI_SOURCE.catalog} on the trunk of ${CLI_SOURCE.tree}`;
  if (olderVersion(cli.api_version, generated.api_version)) return apiCatalog(cli, roles, generated.api_version);
  if ((cli.api_version ?? null) !== generated.api_version) {
    throw new Error(`${where} names API ${cli.api_version ?? 'none'}, but the specification states ${generated.api_version}: land the generated catalog on the CLI (node scripts/spec-catalog.mjs -o api/catalog.json)`);
  }
  const carried = apiCatalog(cli, roles).catalog_sha256;
  if (carried !== generated.catalog_sha256) {
    throw new Error(`${where} is ${carried.slice(0, 12)}, but the specification's catalog is ${generated.catalog_sha256.slice(0, 12)}: land the generated catalog on the CLI (node scripts/spec-catalog.mjs -o api/catalog.json)`);
  }
  return generated;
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

/**
 * tool name -> role, from the role table of spec chapter 8.2 (`| viewer | ... |`).
 * The `token` row holds the execution-token tools, which need no workspace role.
 */
export function specRoles(ch8) {
  const roles = new Map();
  for (const line of ch8.split('\n')) {
    const m = /^\|\s*(viewer|editor|admin|token)\s*\|(.*)\|\s*$/.exec(line);
    if (!m) continue;
    for (const t of m[2].matchAll(/`([a-z_]+\.[a-z_]+)`/g)) if (!roles.has(t[1])) roles.set(t[1], m[1]);
  }
  return roles;
}

const cell = (s) => escapeAngles(String(s ?? '').replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim());

/** A schema's type as the API reference and the specification's argument tables write it. */
export function typeOf(s) {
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

const ROLE_ORDER = ['viewer', 'editor', 'admin', 'token'];

/** How the reference names a role of the table. */
export const roleLabel = (role) => (role === 'token' ? 'no workspace role (an execution-token tool)' : role);

function toolSection(tool, roles) {
  const role = roles.get(tool.name);
  const out = [`## \`${tool.name}\``, ''];
  out.push(`*Carbon SCM specification, chapter 8.2 · role: ${roleLabel(role)}*`, '');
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

/** The reference pages for an API catalog (the output of apiCatalog). */
export function apiPages(catalog, roles, released = []) {
  const families = new Map();
  for (const t of catalog.tools) {
    const f = familyOf(t.name);
    if (!families.has(f)) families.set(f, []);
    families.get(f).push(t);
  }
  const names = [...families.keys()].sort();
  const version = catalog.api_version
    ? `Carbon MCP API **${catalog.api_version}**`
    : 'the catalog names no Carbon MCP API version (ADR-0004 D3)';
  const files = [];
  const index = [
    '---',
    `title: ${yaml('MCP API reference')}`,
    `description: ${yaml(`Every tool of the Carbon MCP API: the ${catalog.tools.length} SCM tools in ${names.length} families, generated from the canonical catalog.`)}`,
    '---',
    '',
    `The Carbon MCP API is the ${catalog.tools.length} SCM tools that [specification chapter 8.2](/spec/identity-tokens-and-reach) names, each with the role it requires (R8.3a): their names, input schemas and behaviour. It holds no resource and no prompt. A conforming server serves every one of them at its MCP endpoint (Streamable HTTP, protocol \`${catalog.protocol_version}\`) and marks each in \`tools/list\` with \`_meta["${API_META_KEY}"]\` set to the API version it serves. Anything else a server offers is that server's own, documented and versioned by it; the specification names a few such consumer tools only to state what Carbon SCM adds to them ([8.2.1](/spec/identity-tokens-and-reach#821-consumer-tools)).`,
    '',
    'These pages are generated from the canonical catalog that the `carbon` CLI carries in its tree. That catalog is the one source.',
    '',
    `- **Version:** ${version}`,
    `- **Catalog:** [\`/api/carbon-mcp-api.json\`](/api/carbon-mcp-api.json) (\`${FORMAT}\`), \`catalog_sha256\` \`${catalog.catalog_sha256}\``,
    released.length
      ? `- **Released versions:** ${released.map((r) => `[${r.version}](/api/carbon-mcp-api-${r.version}.json)`).join(', ')}, each the API in the catalog the newest CLI release cut carrying it sealed.`
      : '- **Released versions:** none yet. Each Carbon MCP API version a CLI release carries will be served at `/api/carbon-mcp-api-X.Y.Z.json`.',
    `- **Source:** [\`api/catalog.json\`](${MIRROR}/blob/main/api/catalog.json) in \`repos/carbon-cli\`, captured with \`carbon api catalog\`; see [The API catalog](/docs/cli/api-catalog) for its canonical form and hash.`,
    '- **Kept matched to the server:** the reference server names the API version it implements in its `initialize` result\'s `_meta["carbon-scm.com/api"]` (its `serverInfo` is its own name and version), and its own CI fails when the catalog it serves changes without that version moving. A daily check on this site, `catalog-drift`, fails when that version and the `api_version` of the catalog above differ, naming both, so a catalog that falls behind the server is caught within a day and fixed by recapturing it on the CLI trunk. The check never stops this site from deploying.',
    '',
    'Check a server against this catalog:',
    '',
    '```sh',
    'curl -sO https://carbon-scm.com/api/carbon-mcp-api.json',
    'carbon api verify carbon-mcp-api.json   # offline: canonical form, hash, version',
    'carbon api diff carbon-mcp-api.json     # against your server: + added, - removed, ~ changed',
    '```',
    '',
    '| Family | Tools | Roles |',
    '| --- | --- | --- |',
    ...names.map((f) => {
      const ts = families.get(f);
      const rs = ROLE_ORDER.filter((r) => ts.some((t) => roles.get(t.name) === r)).map(roleLabel).join(', ');
      return `| [\`${f}\`](/docs/api/${f}) | ${ts.length} | ${rs} |`;
    }),
    '',
  ];
  files.push({ file: 'index.md', content: index.join('\n') });
  for (const f of names) {
    const ts = families.get(f);
    const page = [
      '---',
      `title: ${yaml(`${f}.*`)}`,
      `description: ${yaml(`${ts.length} tool${ts.length === 1 ? '' : 's'}: ${ts.map((t) => t.name).join(', ')}.`.slice(0, 240))}`,
      '---',
      '',
      `${ts.length === 1 ? 'This tool is' : `These ${ts.length} tools are`} part of the Carbon MCP API, defined by the Carbon SCM specification, chapter 8.2.`,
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

export async function toolName(client, want) {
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

/**
 * A release cut's name: the bare version `X.Y.Z` since ADR-0004's Update of
 * 2026-12-19 ("versions carry no v"), `vX.Y.Z` before it.
 */
export const RELEASE_CUT = /^v?(\d+\.\d+\.\d+)$/;
/** The release index's format (the CLI's src/release.rs INDEX_FORMAT). */
export const RELEASES_FORMAT = 'carbon-cli-releases/1';
/** The CLI surface's format (the CLI's src/surface.rs FORMAT). */
export const SURFACE_FORMAT = 'carbon-cli-surface/1';
export const CLI_SURFACE = 'cli-surface.json';

/**
 * API versions restated in place, by decision: version -> the catalog_sha256 of
 * the API subset an older release cut carries, which a newer release cut's
 * catalog of the same version supersedes. Only these may differ; any other
 * difference between release cuts of one API version fails the sync.
 *
 * 1.0.0: ADR-0009 D3 restated the 1.0.0 catalog as the 58 SCM tools, their
 * descriptions pointing at carbon-scm.com, without moving the version (Jeshua,
 * 2026-12-12: "keep version 1.0.0 because nobody is using it anyway except for
 * us"). Release cut v1.0.0's subset hashes to 57e7cfe8…; it is superseded.
 *
 * 4.0.0: release cuts 4.0.0 (2b13decd…) and 5.0.0 (38a68b75…) both carry it;
 * they differ in trees.apply_patch's `replaces`. Carbon Forge serves and
 * records 4.0.0 as 38a68b75…, and 4.1.0 names that catalog since
 * (carbon-scm ITEM-49). A cut never moves, so 4.0.0's is named here.
 */
export const RESTATED = new Map([
  ['1.0.0', new Set(['57e7cfe84d2d083cafa67d2517f205b0962e535bd8e8983f532fa451bb2d72dc'])],
  ['4.0.0', new Set(['2b13decd56ccbb313d8892dd5a2a8a300949022dc1f65f5d2a4c4b635ba21a95'])],
]);

/** Whether an older release cut's catalog of `version` may differ from the newest's. */
export const isRestated = (version, olderSha) => RESTATED.get(version)?.has(olderSha) ?? false;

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
 * that carries it, each the API subset of that cut's catalog (apiCatalog). The CLI's version (the cut's name) and the API version are
 * separate (ADR-0004 D4, revised), so many release cuts may carry one API
 * version; they must agree on its hash, unless the older one's is a restatement
 * RESTATED names. A release cut whose catalog is missing or broken fails the sync.
 */
export async function releasedCatalogs(client, tools, roles, pattern = RELEASE_CUT, current = null, releases = null) {
  const byVersion = new Map();
  for (const cut of await allCuts(client, tools)) {
    const m = pattern.exec(cut.name ?? '');
    if (!m) continue;
    const { entries: es } = await entries(client, tools, 'api/', { snapshot_id: cut.snapshot_id });
    const e = es.find((x) => x.path === CLI_SOURCE.catalog);
    if (!e) throw new Error(`release cut ${cut.name} holds no ${CLI_SOURCE.catalog}`);
    const raw = JSON.parse((await blob(client, tools, e)).toString('utf8'));
    checkCatalog(raw);
    if (releases) releases.push({ cut, version: m[1], api_version: raw.api_version ?? null });
    if (!raw.api_version) continue;
    // ADR-0009 D4: release cuts are compared, and served, as the API alone.
    const catalog = apiCatalog(raw, roles, current);
    const bytes = canonicalPretty(catalog);
    const version = catalog.api_version;
    const seen = byVersion.get(version);
    if (!seen) {
      byVersion.set(version, { version, bytes, sha: catalog.catalog_sha256, cut: cut.name });
    } else if (seen.sha !== catalog.catalog_sha256 && !isRestated(version, catalog.catalog_sha256)) {
      throw new Error(
        `release cuts ${seen.cut} and ${cut.name} both carry Carbon MCP API ${version} with different catalogs; an API change needs a new API version`,
      );
    }
  }
  return [...byVersion.values()];
}

/** Every cuts.notes changeset from release cut `from` (exclusive; null: the start) to `to`, on the CLI's tree. */
async function cutNotes(client, tools, from, to) {
  const out = [];
  let offset = 0;
  for (;;) {
    const r = await withRetries(`cuts.notes ${to}`, () =>
      client.callTool(tools['cuts.notes'], {
        to,
        ...(from ? { from } : {}),
        path_glob: [`${CLI_SOURCE.tree}/**`],
        offset,
        limit: 200,
        workspace: SPEC_SOURCE.workspace,
        instance: SPEC_SOURCE.instance,
      }),
    );
    out.push(...(r.changesets ?? []));
    if (r.next_offset == null) return out;
    offset = r.next_offset;
  }
}

const NOTE_GROUPS = ['feat', 'fix', 'docs', 'chore', 'revert', 'other'];

/**
 * A release's notes as Markdown, from its cuts.notes changesets: grouped as
 * cuts.notes groups them, each intent without its `lane <label>: ` prefix.
 */
export function releaseNotes(changesets) {
  const groups = new Map(NOTE_GROUPS.map((g) => [g, []]));
  for (const c of changesets) {
    const g = groups.has(c.group) ? c.group : 'other';
    const intent = String(c.intent ?? '').replace(/^lane [^:]+: /, '').trim();
    if (intent) groups.get(g).push(intent);
  }
  return [...groups]
    .filter(([, list]) => list.length)
    .map(([g, list]) => `### ${g}\n\n${list.map((i) => `- ${i}`).join('\n')}\n`)
    .join('\n');
}

const API_MAJORS = 'release/api-majors.json';
const API_MAJORS_FORMAT = 'carbon-release-api-majors/1';

/**
 * The Carbon MCP API MAJORs a release accepts, as its cut names them in
 * release/api-majors.json (ADR-0004 D4, Update of 2026-12-29); null for a cut
 * from before the file, which accepts its api_version's MAJOR alone. Fails on
 * a file that does not name that one too.
 */
async function releaseMajors(client, tools, f) {
  const { entries: es } = await entries(client, tools, API_MAJORS, { snapshot_id: f.cut.snapshot_id });
  const e = es.find((x) => x.path === API_MAJORS);
  if (!e) return null;
  const v = JSON.parse((await blob(client, tools, e)).toString('utf8'));
  const where = `release cut ${f.cut.name}: ${API_MAJORS}`;
  if (v.format !== API_MAJORS_FORMAT) throw new Error(`${where} is format ${v.format}, not ${API_MAJORS_FORMAT}`);
  const own = Number(String(f.api_version ?? '').split('.')[0]);
  if (!Array.isArray(v.api_majors) || !v.api_majors.every(Number.isInteger) || !v.api_majors.includes(own)) {
    throw new Error(`${where} must list whole numbers, the MAJOR of its catalog's API ${f.api_version} among them`);
  }
  return v.api_majors;
}

/**
 * The release index: one entry per release cut, newest first. `found` is
 * [{ cut, version, api_version, api_majors, notes, surface }] (surface:
 * whether the cut carries cli-surface.json). Two release cuts of one version
 * fail.
 */
export function releasesIndex(found) {
  const seen = new Set();
  const releases = [];
  for (const f of found) {
    if (seen.has(f.version)) throw new Error(`two release cuts name carbon ${f.version}`);
    seen.add(f.version);
    releases.push({
      version: f.version,
      api_version: f.api_version ?? null,
      api_majors: f.api_majors ?? null,
      date: f.cut.created_at ?? null,
      cut: f.cut.name,
      assets_url: `${MIRROR}/releases/download/nn/${f.cut.name}/`,
      notes: f.notes ?? null,
      surface: f.surface ? `/cli/surface-${f.version}.json` : null,
    });
  }
  releases.sort((a, b) => (olderVersion(a.version, b.version) ? 1 : olderVersion(b.version, a.version) ? -1 : 0));
  return { format: RELEASES_FORMAT, releases };
}

/**
 * For each release cut found by releasedCatalogs (newest first): its notes
 * since the release cut before it, and its cli-surface.json if it carries one.
 * Answers [{ ...found, notes, surface, surfaceBytes }].
 */
export async function releaseDetails(client, tools, found) {
  const out = [];
  for (let i = 0; i < found.length; i += 1) {
    const f = found[i];
    const before = found[i + 1]?.cut.name ?? null;
    const notes = releaseNotes(await cutNotes(client, tools, before, f.cut.name));
    const { entries: es } = await entries(client, tools, CLI_SURFACE, { snapshot_id: f.cut.snapshot_id });
    const e = es.find((x) => x.path === CLI_SURFACE);
    let surfaceBytes = null;
    if (e) {
      surfaceBytes = await blob(client, tools, e);
      const s = JSON.parse(surfaceBytes.toString('utf8'));
      if (s.format !== SURFACE_FORMAT) throw new Error(`release cut ${f.cut.name}: ${CLI_SURFACE} is format ${s.format}, not ${SURFACE_FORMAT}`);
    }
    const api_majors = await releaseMajors(client, tools, f);
    out.push({ ...f, api_majors, notes, surface: Boolean(surfaceBytes), surfaceBytes });
  }
  return out;
}

export async function entries(client, tools, prefix, at = {}) {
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

export async function blob(client, tools, entry) {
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
  if (![...roles.values()].includes('token')) throw new Error(`${SPEC_CH8}: the role table has no token row`);

  console.log(`sync-cli: reading ${CLI_SOURCE.tree} from ${new URL(url).host}${token ? '' : ' (no CARBON_TOKEN set)'}`);
  const client = new McpClient(url, token);
  await withRetries('initialize', () => client.initialize());
  const tools = await withRetries('tools/list', () => toolName(client, ['trees.get', 'blobs.get', 'cuts.list', 'cuts.notes']));

  const docs = await entries(client, tools, CLI_SOURCE.docs);
  const api = await entries(client, tools, 'api/');
  const catEntry = api.entries.find((e) => e.path === CLI_SOURCE.catalog);
  if (!catEntry) throw new Error(`${CLI_SOURCE.tree} has no ${CLI_SOURCE.catalog}`);
  const raw = JSON.parse((await blob(client, tools, catEntry)).toString('utf8'));
  checkCatalog(raw);
  const { generateCatalog, specPages } = await import('./spec-catalog.mjs');
  const readTool = (await withRetries('tools/list', () => toolName(client, ['pages.read'])))['pages.read'];
  const stated = generateCatalog(await specPages(client, readTool));
  const catalog = publishedCatalog(stated, raw, roles);
  const catBytes = canonicalPretty(catalog);
  // The role table is the specification's, so a catalog is judged against its version.
  const current = stated.catalog.api_version;
  if (catalog.api_version !== current) {
    console.log(`sync-cli: WARNING: the specification states Carbon MCP API ${current}, but ${CLI_SOURCE.catalog} on the trunk of ${CLI_SOURCE.tree} is ${catalog.api_version}; publishing ${catalog.api_version} until the generated catalog lands on the CLI (node scripts/spec-catalog.mjs -o api/catalog.json)`);
  }

  const found = [];
  const released = await releasedCatalogs(client, tools, roles, RELEASE_CUT, current, found);
  const details = await releaseDetails(client, tools, found);
  const index = releasesIndex(details);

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
  writes.push({ target: 'public/cli/releases.json', content: `${JSON.stringify(index, null, 2)}\n` });
  for (const d of details) {
    if (d.surfaceBytes) writes.push({ target: `public/cli/surface-${d.version}.json`, content: d.surfaceBytes });
  }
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
    `sync-cli: ${released.length} released catalog(s), ${index.releases.length} release(s) in the index; ${process.env.CARBON_CLI_LANE ? `lane ${process.env.CARBON_CLI_LANE}` : `trunk revision ${docs.revision}`}; ${guide.length - 1} guide pages, ${catalog.tools.length} SCM tools (the role table names ${roles.size}; ${raw.tools.length} in the tree's catalog), catalog ${catalog.catalog_sha256.slice(0, 12)}; wrote ${writes.length} files, ${total} bytes`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    for (const line of failureLines('sync-cli', `${err?.message ?? err}. Nothing was written.`)) console.error(line);
    process.exit(1);
  });
}

