#!/usr/bin/env node
/**
 * The Carbon MCP API catalog, generated from the specification (carbon-scm
 * ADR-0009, Update of 2026-12-20, second; ADR-0004 D6, Update of the same
 * date; zaru ITEM-1057).
 *
 * Each SCM tool is stated in the specification by a section whose fenced
 * `carbon-tool` block holds the tool (name, description, inputSchema,
 * annotations) and is normative; the argument table above it is its readable
 * form. Chapter 8.2 names the SCM tools in its role table and states the API
 * version and MCP protocol version once, in a `carbon-api` block. This script
 * emits the canonical `carbon-mcp-catalog/1` catalog and its catalog_sha256,
 * by the same canonical form and hash as `carbon api catalog`. It refuses a
 * specification where a named tool has no block, a block names a tool the
 * role table does not, two blocks name one tool, or a table disagrees with
 * its block, and writes nothing then.
 *
 * Usage:
 *   node scripts/spec-catalog.mjs [--from <dir> | --lane <label>] [-o <file>] [--check <catalog.json>]
 *   --from   read the specification's Markdown from a directory (as sync-spec
 *            writes it to content/spec/) instead of over MCP
 *   --lane   read each page as this open lane of the specification's workspace
 *            has it, instead of the trunk (zaru ITEM-2491)
 *   -o       write the catalog there (default: stdout)
 *   --check  compare its catalog_sha256 with a catalog file's, exit 1 if they differ
 * The catalog is alone on stdout. Its catalog_sha256, and the size and SHA-256
 * of the file, go to stderr.
 * Environment (without --from): CARBON_MCP_URL or CARBON_SERVER, CARBON_TOKEN, as sync-spec.
 */
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { McpClient, SPEC_SOURCE, resolveReadTool, withRetries } from './sync-spec.mjs';
import { canonicalPretty, sortKeys, specRoles, surfaceHash } from './sync-cli.mjs';
import { TOOL_FENCE, tableType } from './spec-tools-bootstrap.mjs';

export const API_FENCE = 'carbon-api';
const FORMAT = 'carbon-mcp-catalog/1';
const DEFAULT_MCP_URL = 'https://100monkeys-ai.carbonforge.dev/api/mcp';

const fences = (md, tag) => [...md.matchAll(new RegExp(`^\`\`\`${tag}[ \\t]*\\n([\\s\\S]*?)\\n\`\`\`[ \\t]*$`, 'gm'))];

/** The argument table rows in a section's text: name -> {type, required}. */
function tableRows(text) {
  const rows = new Map();
  for (const line of text.split('\n')) {
    if (!/^\|\s*`[^`]+`\s*\|/.test(line)) continue;
    const cells = line
      .split(/(?<!\\)\|/)
      .slice(1, -1)
      .map((c) => c.trim());
    const name = /^`([^`]+)`$/.exec(cells[0])?.[1];
    if (!name || cells.length < 3) continue;
    rows.set(name, { type: cells[1], required: cells[2] });
  }
  return rows;
}

/** A table cell's text as Markdown renders it: the page store escapes what it saves. */
const unescapeCell = (s) =>
  s
    .replace(/\\([\\`*_{}\[\]()#+\-.!|<>~])/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

/** Where a check of one block's table against the block fails. */
function tableProblems(tool, sectionText) {
  const props = tool.inputSchema?.properties ?? {};
  const required = new Set(tool.inputSchema?.required ?? []);
  const rows = tableRows(sectionText);
  const out = [];
  if (Object.keys(props).length && !rows.size) {
    out.push(`${tool.name}: the block has arguments, but its section has no argument table`);
    return out;
  }
  for (const name of Object.keys(props).sort()) {
    const row = rows.get(name);
    if (!row) {
      out.push(`${tool.name}: \`${name}\` is in the block, but not in the table`);
      continue;
    }
    const want = required.has(name) ? 'yes' : 'no';
    if (row.required !== want) {
      out.push(`${tool.name}: \`${name}\` is ${want === 'yes' ? 'required' : 'optional'} by the block, but the table says ${row.required}`);
    }
    const type = tableType(props[name]) || 'any';
    if (unescapeCell(row.type) !== unescapeCell(type)) {
      out.push(`${tool.name}: \`${name}\` is ${unescapeCell(type)} in the block, but the table says ${unescapeCell(row.type)}`);
    }
  }
  for (const name of rows.keys()) {
    if (!(name in props)) out.push(`${tool.name}: \`${name}\` is in the table, but not in the block`);
  }
  return out;
}

/**
 * The catalog the specification states, or null with the problems.
 * pages: [{ path, markdown }].
 */
export function generateCatalog(pages) {
  const problems = [];
  const ch8 = pages.find((p) => /^## 8\.2 /m.test(p.markdown));
  if (!ch8) problems.push('no page holds chapter 8.2, the role table of the SCM tools');
  const roles = specRoles(ch8?.markdown ?? '');

  const apis = pages.flatMap((p) => fences(p.markdown, API_FENCE).map((m) => ({ page: p.path, raw: m[1] })));
  let api = null;
  if (apis.length !== 1) {
    problems.push(`the specification must state the API version once, in one \`${API_FENCE}\` block; it has ${apis.length}`);
  } else {
    try {
      api = JSON.parse(apis[0].raw);
      if (typeof api.api_version !== 'string' || typeof api.protocol_version !== 'string') {
        problems.push(`the \`${API_FENCE}\` block in ${apis[0].page} must hold api_version and protocol_version`);
      }
    } catch (err) {
      problems.push(`the \`${API_FENCE}\` block in ${apis[0].page} is not JSON (${err.message})`);
    }
  }

  const seen = new Map();
  for (const page of pages) {
    const blocks = fences(page.markdown, TOOL_FENCE);
    for (const m of blocks) {
      let tool;
      try {
        tool = JSON.parse(m[1]);
      } catch (err) {
        problems.push(`a \`${TOOL_FENCE}\` block in ${page.path} is not JSON (${err.message})`);
        continue;
      }
      if (typeof tool?.name !== 'string' || typeof tool.description !== 'string' || !tool.inputSchema) {
        problems.push(`a \`${TOOL_FENCE}\` block in ${page.path} lacks name, description or inputSchema`);
        continue;
      }
      if (seen.has(tool.name)) {
        problems.push(`${tool.name}: two \`${TOOL_FENCE}\` blocks (${seen.get(tool.name).page} and ${page.path})`);
        continue;
      }
      if (!roles.has(tool.name)) problems.push(`${tool.name}: a \`${TOOL_FENCE}\` block in ${page.path}, but not in the role table of 8.2`);
      // The section: from the last heading before the block to the block.
      const before = page.markdown.slice(0, m.index);
      const start = [...before.matchAll(/^#{2,6} /gm)].at(-1)?.index ?? 0;
      problems.push(...tableProblems(tool, before.slice(start)));
      seen.set(tool.name, { page: page.path, tool });
    }
  }
  for (const name of [...roles.keys()].sort()) {
    if (!seen.has(name)) problems.push(`${name}: named in the role table of 8.2, but has no \`${TOOL_FENCE}\` block`);
  }
  if (problems.length) return { catalog: null, problems };

  const tools = [...seen.values()]
    .map((s) => sortKeys(s.tool))
    .sort((a, b) => Buffer.compare(Buffer.from(a.name), Buffer.from(b.name)));
  const catalog = {
    format: FORMAT,
    api_version: api.api_version,
    protocol_version: api.protocol_version,
    server: { name: 'carbon-scm-spec' },
    prompts: [],
    resources: { resources: [], templates: [] },
    tools,
  };
  catalog.catalog_sha256 = surfaceHash(catalog);
  return { catalog: sortKeys(catalog), problems: [] };
}

/**
 * The specification's pages as their Markdown, read over an initialized MCP
 * client: the stored text, not sync-spec's rendering of it. `readTool` is the
 * name the server offers pages.read under. With `lane`, each page is read as
 * that open lane has it; a page in conflict there has no text and is refused.
 */
export async function specPages(client, readTool = 'pages.read', lane = undefined) {
  const pages = [];
  for (const p of SPEC_SOURCE.pages) {
    const page = await withRetries(`pages.read ${p}`, () =>
      client.callTool(readTool, {
        workspace: SPEC_SOURCE.workspace,
        instance: SPEC_SOURCE.instance,
        pathOrId: p,
        ...(lane === undefined ? {} : { lane }),
      }),
    );
    if (page?.conflict) throw new Error(`pages.read ${p}: the page is in conflict on the lane ${lane}; resolve it there first`);
    if (page?.path !== p) throw new Error(`pages.read ${p} answered page ${page?.path ?? 'none'}`);
    pages.push({ path: p, markdown: page.content_md ?? page.body_md ?? page.content ?? '' });
  }
  return pages;
}

async function readPages(from, lane) {
  if (from) {
    const files = (await fs.readdir(from)).filter((f) => f.endsWith('.md')).sort();
    return Promise.all(files.map(async (f) => ({ path: f, markdown: await fs.readFile(path.join(from, f), 'utf8') })));
  }
  const url = process.env.CARBON_MCP_URL || process.env.CARBON_SERVER || DEFAULT_MCP_URL;
  const client = new McpClient(url, process.env.CARBON_TOKEN || '');
  await withRetries('initialize', () => client.initialize());
  const readTool = await withRetries('tools/list', () => resolveReadTool(client));
  return specPages(client, readTool, lane);
}

async function main() {
  const args = process.argv.slice(2);
  const opt = (flag) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const lane = opt('--lane');
  if (args.includes('--lane')) {
    // Never the trunk in place of a lane that was meant.
    if (!lane || lane.startsWith('-')) throw new Error('--lane needs the label of a lane');
    if (args.includes('--from')) throw new Error('--lane reads over MCP and --from reads a directory; name one of them');
  }
  const { catalog, problems } = generateCatalog(await readPages(opt('--from'), lane));
  if (!catalog) throw new Error(`the specification states no catalog:\n- ${problems.join('\n- ')}`);
  const text = canonicalPretty(catalog);
  const out = opt('-o');
  if (out) await fs.writeFile(out, text);
  else if (!opt('--check')) process.stdout.write(text);
  const sha256 = crypto.createHash('sha256').update(text).digest('hex');
  console.error(`spec-catalog: Carbon MCP API ${catalog.api_version}, ${catalog.tools.length} tools, from ${lane ? `the lane ${lane}` : (opt('--from') ?? 'the trunk')}`);
  console.error(`spec-catalog: catalog_sha256 ${catalog.catalog_sha256}`);
  console.error(`spec-catalog: file sha256 ${sha256}, ${Buffer.byteLength(text)} bytes`);
  const check = opt('--check');
  if (check) {
    const other = JSON.parse(await fs.readFile(check, 'utf8'));
    const theirs = surfaceHash(other);
    if (theirs !== catalog.catalog_sha256) {
      throw new Error(`the specification's catalog is ${catalog.catalog_sha256}, but ${check} is ${theirs}`);
    }
    console.error(`spec-catalog: ${catalog.tools.length} tools, catalog_sha256 ${catalog.catalog_sha256}, equal to ${check}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`spec-catalog: FAILED: ${err?.message ?? err}`);
    process.exit(1);
  });
}
