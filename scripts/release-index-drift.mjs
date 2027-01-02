#!/usr/bin/env node
/**
 * The release index's drift check (carbon-scm ITEM-46).
 *
 * `carbon upgrade`, `carbon changes` and the major-version refusal read the
 * releases of `carbon` from carbon-scm.com's /cli/releases.json. The site's
 * build writes it from the release cuts of the workspace
 * (scripts/sync-cli.mjs), so a release is in it only once a deploy after the
 * cut has gone through. While deploys fail, whatever the cause, every carbon
 * reads an index without the newest release. This check compares the live
 * index with the release cuts and fails, naming each release it lacks.
 *
 * It reads and never writes, and it runs beside the catalog's drift check
 * (.github/workflows/catalog-drift.yml), so it reports a site that no longer
 * deploys from outside the deploy.
 *
 * Environment: CARBON_MCP_URL or CARBON_SERVER, and CARBON_TOKEN, as sync-cli;
 * SITE_URL, the site to read (default https://carbon-scm.com).
 */
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { RELEASE_CUT, RELEASES_FORMAT, toolName } from './sync-cli.mjs';
import { McpClient, SPEC_SOURCE, withRetries } from './sync-spec.mjs';

const DEFAULT_MCP_URL = 'https://100monkeys-ai.carbonforge.dev/api/mcp';
const DEFAULT_SITE_URL = 'https://carbon-scm.com';
/** How long after its cut a release may be missing: the site syncs every 30 minutes. */
export const GRACE_MS = 2 * 60 * 60 * 1000;

/**
 * Null when the index at `url` lists every release cut older than GRACE_MS;
 * otherwise the failure, naming each release it lacks and the fix. `cuts` are
 * cuts.list's, of which only release cuts count; `now` is in milliseconds.
 */
export function releaseIndexDrift({ cuts, index, url, now }) {
  if (index?.format !== RELEASES_FORMAT || !Array.isArray(index.releases)) {
    return `${url} is not a release index (${RELEASES_FORMAT}), so no carbon can read which releases there are.`;
  }
  const listed = new Set(index.releases.map((r) => r.version));
  const missing = [];
  for (const cut of cuts) {
    const version = RELEASE_CUT.exec(cut.name ?? '')?.[1];
    if (!version || listed.has(version)) continue;
    if (now - Date.parse(cut.created_at) < GRACE_MS) continue;
    missing.push(`${version} (cut ${cut.created_at})`);
  }
  if (!missing.length) return null;
  return `${url} lacks ${missing.length === 1 ? 'the release' : 'the releases'} ${missing.join(', ')}: \`carbon upgrade\` and \`carbon changes\` cannot see ${missing.length === 1 ? 'it' : 'them'}. The index is written by the site's build, so a deploy of carbon-scm.com has not gone through since. Fix: read the newest run of deploy.yml, clear what stops it, and deploy.`;
}

async function releaseCuts(client, tools) {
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
    out.push(...(r.cuts ?? []).filter((c) => RELEASE_CUT.test(c.name ?? '')));
    if (r.next_offset == null) return out;
    offset = r.next_offset;
  }
}

async function main() {
  const mcp = process.env.CARBON_MCP_URL || process.env.CARBON_SERVER || DEFAULT_MCP_URL;
  const site = (process.env.SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
  const url = `${site}/cli/releases.json`;
  const client = new McpClient(mcp, process.env.CARBON_TOKEN || '');
  await withRetries('initialize', () => client.initialize());
  const tools = await withRetries('tools/list', () => toolName(client, ['cuts.list']));
  const cuts = await releaseCuts(client, tools);
  if (!cuts.length) throw new Error('cuts.list names no release cut, so the index cannot be checked');
  const index = await withRetries(url, async () => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url} answered ${res.status}`);
    return res.json();
  });
  const drift = releaseIndexDrift({ cuts, index, url, now: Date.now() });
  if (drift) throw new Error(drift);
  console.log(`release-index-drift: ${url} lists every release cut (${cuts.length}) older than two hours: no drift.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`release-index-drift: FAILED: ${err?.message ?? err}`);
    process.exit(1);
  });
}
