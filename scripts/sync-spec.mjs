#!/usr/bin/env node
/**
 * Build-time projection of the Carbon SCM specification (ADR-0001 D3: one
 * source of truth, projected at build time).
 *
 * The specification's source of truth is the `spec` pages of the `carbon-scm`
 * workspace on instance `100monkeys-ai`. This script reads every one of them
 * over the Carbon Forge MCP endpoint (Streamable HTTP, JSON-RPC) and writes
 * them as Markdown into `content/spec/`, where fumadocs-mdx compiles them with
 * `format: 'md'` (it does so for every file not ending in `.mdx`). None of
 * the files it writes is committed: see `.gitignore`.
 *
 * Environment:
 *   CARBON_MCP_URL  the MCP endpoint (else CARBON_SERVER, as `carbon exec` sets it;
 *                   default https://100monkeys-ai.carbonforge.dev/api/mcp)
 *   CARBON_TOKEN    a read-only bearer token; sent only when set, never logged
 *
 * Any page that cannot be read fails the whole sync with a non-zero exit and
 * nothing written: no partial spec, no placeholder.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

export const SPEC_SOURCE = {
  instance: '100monkeys-ai',
  workspace: '9cdb44d4-8f08-4972-9482-2f1b895ee432',
  /** Chapter order: the page tree follows it. */
  pages: [
    'spec',
    'spec/introduction',
    'spec/data-model',
    'spec/content-addressing-and-seal',
    'spec/trees-and-revisions',
    'spec/changesets-and-trunk',
    'spec/lanes',
    'spec/lanes-2',
    'spec/lanes-3',
    'spec/cuts-and-snapshots',
    'spec/git-archive',
    'spec/identity-tokens-and-reach',
    'spec/hooks',
    'spec/conformance',
    'spec/conformance-2',
    'spec/sources',
    'spec/pipelines',
    'spec/reference-client',
    'spec/license',
  ],
  /** Hand-written pages of the collection, committed in the tree, listed after the chapters. */
  extraPages: ['seal-verification'],
};

const DEFAULT_MCP_URL = 'https://100monkeys-ai.carbonforge.dev/api/mcp';
const PROTOCOL_VERSION = '2025-06-18';
const OUT_DIR = 'content/spec';
const ATTEMPTS = 4;

// ---------------------------------------------------------------------------
// Transform: one workspace page -> one Markdown file of the spec collection.
// ---------------------------------------------------------------------------

/** `spec` -> `index`, `spec/git-archive` -> `git-archive`. */
export function slugOf(pagePath) {
  if (pagePath === 'spec') return 'index';
  if (!pagePath.startsWith('spec/')) throw new Error(`Not a spec page: ${pagePath}`);
  return pagePath.slice('spec/'.length);
}

/** Drop the leading `# H1` (Fumadocs renders the title) and the `> Moved …` provenance blockquote. */
export function stripHeader(body) {
  const lines = body.replace(/\r\n?/g, '\n').split('\n');
  let i = 0;
  const skipBlank = () => {
    while (i < lines.length && lines[i].trim() === '') i++;
  };
  skipBlank();
  if (i < lines.length && /^#\s/.test(lines[i])) {
    i++;
    skipBlank();
  }
  if (i < lines.length && /^>\s*Moved\s/.test(lines[i])) {
    while (i < lines.length && /^>/.test(lines[i])) i++;
    skipBlank();
  }
  return lines.slice(i).join('\n');
}

/** `/carbon-scm/p/spec/<x>` -> `/spec/<x>`, `/carbon-scm/p/spec` -> `/spec`, in link targets only. */
export function rewriteLinks(md) {
  return md.replace(/(\]\(\s*<?)\/carbon-scm\/p\/spec(?=[/#?)>\s])/g, '$1/spec');
}

/**
 * fumadocs-mdx compiles `.md` with @mdx-js/mdx `format: 'md'`, whose pipeline
 * removes raw HTML. The spec writes placeholders as `<path>`, `<id>`, … in
 * prose, which CommonMark parses as HTML and which would vanish. Escape every
 * `<` outside code (fenced blocks and inline code spans) as `&lt;`, keeping
 * autolinks (`<https://…>`).
 */
export function escapeAngles(md) {
  const out = [];
  let fence = null;
  for (const line of md.split('\n')) {
    const m = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (fence) {
      if (m && m[1][0] === fence[0] && m[1].length >= fence.length && line.trim() === m[1]) fence = null;
      out.push(line);
      continue;
    }
    if (m) {
      fence = m[1];
      out.push(line);
      continue;
    }
    out.push(escapeInline(line));
  }
  return out.join('\n');
}

function escapeInline(line) {
  let res = '';
  let i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (ch === '\\' && i + 1 < line.length) {
      res += line.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (ch === '`') {
      let n = 1;
      while (line[i + n] === '`') n++;
      const ticks = '`'.repeat(n);
      let j = i + n;
      let close = -1;
      while (j < line.length) {
        const k = line.indexOf(ticks, j);
        if (k === -1) break;
        if (line[k + n] !== '`' && line[k - 1] !== '`') {
          close = k;
          break;
        }
        j = k + 1;
        while (line[j] === '`') j++;
      }
      if (close === -1) {
        res += ticks;
        i += n;
      } else {
        res += line.slice(i, close + n);
        i = close + n;
      }
      continue;
    }
    if (ch === '<') {
      const auto = /^<(https?:\/\/[^\s<>]*|mailto:[^\s<>]*)>/.exec(line.slice(i));
      if (auto) {
        res += auto[0];
        i += auto[0].length;
        continue;
      }
      res += '&lt;';
      i++;
      continue;
    }
    res += ch;
    i++;
  }
  return res;
}

/** Markdown inline -> plain text, for a description. */
export function plainText(md) {
  return md
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`+/g, '')
    .replace(/(\*\*|__)/g, '')
    .replace(/\\([\\`*_{}[\]()#+\-.!<>|"])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(text, max = 200) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(' ') > 80 ? cut.lastIndexOf(' ') : max).replace(/[,;:.]$/, '') + '…';
}

/** The summaries the index page's chapter list gives each chapter: slug -> sentence. */
export function chapterSummaries(indexBody) {
  const out = new Map();
  for (const line of indexBody.split('\n')) {
    const m = /^\s*\d+\.\s+(.*?\]\([^)]*\)[^:]*):\s+(.+)$/.exec(line);
    if (!m) continue;
    const summary = plainText(m[2]);
    for (const link of m[1].matchAll(/\]\(\/carbon-scm\/p\/spec\/([a-z0-9-]+)\)/g)) {
      out.set(link[1], summary.charAt(0).toUpperCase() + summary.slice(1));
    }
  }
  return out;
}

/** The first prose paragraph that is not the shared preamble. */
export function firstParagraph(body) {
  for (const para of body.split(/\n\s*\n/)) {
    const p = para.trim();
    if (!p || /^(#|>|\||```|~~~|[-*+] |\d+\. )/.test(p)) continue;
    if (/^Part of the \[/.test(p) || /^This specification is an open specification/.test(p)) continue;
    return truncate(plainText(p));
  }
  return '';
}

/** The page title, without the `Carbon SCM: ` prefix every chapter carries. */
export function titleOf(page) {
  return String(page.title ?? '').replace(/^Carbon SCM:\s*/, '').trim();
}

/** YAML double-quoted scalar (JSON strings are valid YAML). */
const yamlString = (s) => JSON.stringify(s);

/**
 * page: what `pages.read` answers ({ path, title, body_md, metadata }).
 * summaries: chapterSummaries() of the index page.
 * Returns { slug, file, content }.
 */
export function transformPage(page, summaries = new Map()) {
  if (typeof page?.body_md !== 'string' || !page.body_md.trim()) {
    throw new Error(`Page ${page?.path ?? '?'} has no body`);
  }
  const slug = slugOf(page.path);
  const title = titleOf(page);
  if (!title) throw new Error(`Page ${page.path} has no title`);
  const body = stripHeader(page.body_md);
  const description =
    (typeof page.metadata?.description === 'string' && page.metadata.description.trim()) ||
    summaries.get(slug) ||
    firstParagraph(body);
  const md = escapeAngles(rewriteLinks(body)).replace(/\s*$/, '\n');
  const front = ['---', `title: ${yamlString(title)}`];
  if (description) front.push(`description: ${yamlString(description)}`);
  front.push('---', '');
  return { slug, file: `${slug}.md`, content: front.join('\n') + '\n' + md };
}

export function metaJson() {
  const pages = SPEC_SOURCE.pages.map(slugOf).concat(SPEC_SOURCE.extraPages);
  return JSON.stringify({ title: 'Carbon SCM Specification', pages }, null, 2) + '\n';
}

// ---------------------------------------------------------------------------
// MCP Streamable HTTP client.
// ---------------------------------------------------------------------------

class McpError extends Error {
  constructor(message, { retryable = false } = {}) {
    super(message);
    this.retryable = retryable;
  }
}

function parseSse(text) {
  const messages = [];
  for (const event of text.split(/\r?\n\r?\n/)) {
    const data = event
      .split(/\r?\n/)
      .filter((l) => l.startsWith('data:'))
      .map((l) => l.slice(5).replace(/^ /, ''))
      .join('\n');
    if (!data) continue;
    try {
      messages.push(JSON.parse(data));
    } catch {
      /* not JSON: ignore */
    }
  }
  return messages;
}

/**
 * The key a server marks each Carbon MCP API tool with, and answers the API
 * version it implements under on its `initialize` result (carbon-scm
 * ADR-0009 D2, Update of 2026-12-20).
 */
export const API_META_KEY = 'carbon-scm.com/api';

/**
 * The Carbon MCP API version an `initialize` result says the server
 * implements: its `_meta["carbon-scm.com/api"]`, or null. `serverInfo` is the
 * server's own name and version and is never read as the API's.
 */
export function servedApiVersion(result) {
  const v = result?._meta?.[API_META_KEY];
  return typeof v === 'string' ? v : null;
}

export class McpClient {
  constructor(url, token) {
    this.url = url;
    this.token = token;
    this.sessionId = null;
    this.protocolVersion = null;
    /** The server's `initialize` serverInfo: its own name and version. */
    this.serverInfo = null;
    /** The Carbon MCP API version the server implements (`servedApiVersion`). */
    this.apiVersion = null;
    this.nextId = 1;
  }

  headers() {
    const h = {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    };
    if (this.sessionId) h['mcp-session-id'] = this.sessionId;
    if (this.protocolVersion) h['mcp-protocol-version'] = this.protocolVersion;
    if (this.token) h.authorization = `Bearer ${this.token}`;
    return h;
  }

  async post(message) {
    let res;
    try {
      res = await fetch(this.url, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify(message),
        signal: AbortSignal.timeout(60_000),
      });
    } catch (err) {
      throw new McpError(`${message.method}: request failed (${err?.cause?.code ?? err?.name ?? 'network error'})`, {
        retryable: true,
      });
    }
    const sid = res.headers.get('mcp-session-id');
    if (sid) this.sessionId = sid;
    return res;
  }

  async request(method, params) {
    const id = this.nextId++;
    const res = await this.post({ jsonrpc: '2.0', id, method, params });
    const text = await res.text();
    const type = res.headers.get('content-type') ?? '';
    let messages = [];
    if (type.includes('text/event-stream')) messages = parseSse(text);
    else {
      try {
        const parsed = JSON.parse(text);
        messages = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        messages = [];
      }
    }
    const reply = messages.find((m) => m && m.id === id);
    if (reply?.error) {
      throw new McpError(`${method}: JSON-RPC error ${reply.error.code}: ${String(reply.error.message).slice(0, 300)}`, {
        retryable: false,
      });
    }
    if (!res.ok) {
      const retryable = res.status === 429 || res.status >= 500;
      throw new McpError(`${method}: HTTP ${res.status} ${res.statusText}`.trim(), { retryable });
    }
    if (!reply) throw new McpError(`${method}: no JSON-RPC reply in the response`, { retryable: true });
    return reply.result;
  }

  async notify(method, params) {
    const res = await this.post({ jsonrpc: '2.0', method, ...(params ? { params } : {}) });
    await res.text();
    if (!res.ok) throw new McpError(`${method}: HTTP ${res.status} ${res.statusText}`.trim(), { retryable: res.status >= 500 });
  }

  async initialize() {
    this.sessionId = null;
    this.protocolVersion = null;
    const result = await this.request('initialize', {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: 'carbon-scm-site/sync-spec', version: '1.0.0' },
    });
    this.protocolVersion = result?.protocolVersion ?? PROTOCOL_VERSION;
    this.serverInfo = result?.serverInfo ?? null;
    this.apiVersion = servedApiVersion(result);
    await this.notify('notifications/initialized');
  }

  async callTool(name, args) {
    const result = await this.request('tools/call', { name, arguments: args });
    for (const rider of toolRiders(result)) process.stderr.write(`carbon: ${rider}\n`);
    return toolPayload(name, result);
  }
}

const textItems = (result) => (result?.content ?? []).filter((c) => c?.type === 'text').map((c) => c.text);

/**
 * A tool reply's payload, by the rule carbon-scm ITEM-17 set for the CLI
 * (Carbon Forge ADR-0238 D4): structuredContent when the server sends it,
 * else the first text item as JSON. An error's message is the first text item.
 * The text items after the first are riders (toolRiders) and never part of it.
 */
export function toolPayload(name, result) {
  const first = textItems(result)[0] ?? '';
  if (result?.isError) throw new McpError(`${name}: ${first.slice(0, 300) || 'tool error'}`);
  if (result?.structuredContent && typeof result.structuredContent === 'object') return result.structuredContent;
  try {
    return JSON.parse(first);
  } catch {
    throw new McpError(`${name}: the tool answered no JSON`);
  }
}

/**
 * The riders of a tool reply: its text items after the first (a seat token's
 * working set, notices). callTool writes each to stderr as the CLI does, so a
 * script never hides them.
 */
export function toolRiders(result) {
  return textItems(result).slice(1);
}

export async function withRetries(label, fn) {
  let last;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      return await fn();
    } catch (err) {
      last = err;
      if (!(err instanceof McpError) || !err.retryable || attempt === ATTEMPTS) break;
      const wait = 500 * 2 ** (attempt - 1);
      console.warn(`sync-spec: ${label}: attempt ${attempt} failed (${err.message}); retrying in ${wait} ms`);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
  throw last;
}

/**
 * The lines a failed script prints. In a GitHub Actions run the second is an
 * `::error` workflow command, which makes the message an annotation of the
 * job: a deploy's status shows those, and not the log. Its data is one line,
 * with `%`, CR and LF escaped as the runner decodes them (carbon-scm ITEM-46).
 */
export function failureLines(script, message, env = process.env) {
  const line = `${script}: FAILED: ${message}`;
  if (env.GITHUB_ACTIONS !== 'true') return [line];
  const data = line.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  return [line, `::error title=${script}::${data}`];
}

/** The spec names tools `family.verb`; an MCP transport MAY expose them as `family_verb`. */
export async function resolveReadTool(client) {
  let cursor;
  const names = new Set();
  do {
    const result = await client.request('tools/list', cursor ? { cursor } : {});
    for (const t of result?.tools ?? []) names.add(t?.name);
    cursor = result?.nextCursor;
  } while (cursor);
  const name = ['pages.read', 'pages_read'].find((n) => names.has(n));
  if (!name) throw new McpError('tools/list: the server offers no pages.read tool');
  return name;
}

async function readAllPages(client) {
  await withRetries('initialize', () => client.initialize());
  const tool = await withRetries('tools/list', () => resolveReadTool(client));
  const pages = [];
  for (const pathOrId of SPEC_SOURCE.pages) {
    const page = await withRetries(pathOrId, async () => {
      try {
        return await client.callTool(tool, {
          pathOrId,
          workspace: SPEC_SOURCE.workspace,
          instance: SPEC_SOURCE.instance,
        });
      } catch (err) {
        // A session the server forgot (HTTP 404) is re-opened once per attempt.
        if (err instanceof McpError && /HTTP 404/.test(err.message) && client.sessionId) {
          await client.initialize();
          err.retryable = true;
        }
        throw err;
      }
    });
    if (page?.path !== pathOrId) throw new Error(`pages.read ${pathOrId} answered page ${page?.path ?? 'none'}`);
    pages.push(page);
  }
  return pages;
}

async function main() {
  const url = process.env.CARBON_MCP_URL || process.env.CARBON_SERVER || DEFAULT_MCP_URL;
  const token = process.env.CARBON_TOKEN || '';
  const root = process.cwd();
  const outDir = path.resolve(root, OUT_DIR);

  console.log(`sync-spec: reading ${SPEC_SOURCE.pages.length} spec pages from ${new URL(url).host}${token ? '' : ' (no CARBON_TOKEN set)'}`);
  const client = new McpClient(url, token);
  const pages = await readAllPages(client);

  const summaries = chapterSummaries(pages[0].body_md);
  const files = pages.map((p) => transformPage(p, summaries));
  files.push({ file: 'meta.json', content: metaJson() });

  // Every page was read and transformed: only now is anything written.
  await fs.mkdir(outDir, { recursive: true });
  let total = 0;
  for (const f of files) {
    const target = path.join(outDir, f.file);
    await fs.writeFile(target, f.content);
    const size = Buffer.byteLength(f.content);
    total += size;
    console.log(`  ${path.relative(root, target)}  ${size} bytes`);
  }
  console.log(`sync-spec: wrote ${files.length} files (${files.length - 1} pages + meta.json), ${total} bytes`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    const hint = process.env.CARBON_TOKEN ? '' : ' (CARBON_TOKEN is not set; the spec workspace is private)';
    for (const line of failureLines('sync-spec', `${err?.message ?? err}${hint}. Nothing was written.`)) console.error(line);
    process.exit(1);
  });
}
