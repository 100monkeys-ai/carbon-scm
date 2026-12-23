#!/usr/bin/env node
/**
 * The published catalog's drift check.
 *
 * carbon-scm.com publishes the Carbon MCP API catalog at
 * /api/carbon-mcp-api.json as the specification generates it
 * (scripts/spec-catalog.mjs; carbon-scm ADR-0009, Update of 2026-12-20,
 * second) and `api/catalog.json` on the trunk of the code tree
 * `repos/carbon-cli` carries it; while the specification is ahead, sync-cli
 * publishes the version the CLI carries. Nothing moves either when the
 * server's API does. The reference server names the API version it implements as its
 * `initialize` result's `_meta["carbon-scm.com/api"]` (carbon-scm ADR-0009,
 * Update of 2026-12-20; its serverInfo is its own), and its own CI fails when the catalog it
 * serves changes without that version moving. So the published catalog is the
 * API the server speaks exactly when the two versions are equal, and this
 * check fails, naming both and the fix, when they are not.
 *
 * It reads and never writes, and it runs in its own workflow
 * (.github/workflows/catalog-drift.yml), so a stale catalog fails loudly
 * without stopping the site's deploy.
 *
 * Environment: CARBON_MCP_URL or CARBON_SERVER, and CARBON_TOKEN, as sync-cli.
 */
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { CLI_SOURCE, blob, entries, olderVersion, toolName } from './sync-cli.mjs';
import { McpClient, withRetries } from './sync-spec.mjs';

const DEFAULT_MCP_URL = 'https://100monkeys-ai.carbonforge.dev/api/mcp';

/**
 * Null when the trunk catalog's api_version (`published`) is the API version
 * the reference server speaks (`served`); otherwise the failure, naming both
 * versions and the fix.
 */
export function catalogDrift({ served, published, server }) {
  if (!served) {
    return `The reference server ${server} names no Carbon MCP API version in its initialize result's _meta["carbon-scm.com/api"], so the published catalog cannot be checked.`;
  }
  if (!published) {
    return `${CLI_SOURCE.catalog} on the trunk of ${CLI_SOURCE.tree} names no api_version, so the published catalog cannot be checked against the Carbon MCP API ${served} that ${server} speaks.`;
  }
  if (served === published) return null;
  const fix = `Fix: state the API the server speaks in the specification (the tools' \`carbon-tool\` blocks and the specification's \`carbon-api\` block in chapter 8.2, at ${served}), land the catalog scripts/spec-catalog.mjs generates from it as ${CLI_SOURCE.catalog} on the CLI trunk; the next deploy of carbon-scm.com publishes it.`;
  return `The reference server ${server} speaks Carbon MCP API ${served}, but ${CLI_SOURCE.catalog} on the trunk of ${CLI_SOURCE.tree} is ${published}${olderVersion(served, published) ? ', ahead of what any server speaks' : ''}: carbon-scm.com publishes a catalog that is not the API. ${fix}`;
}

async function main() {
  const url = process.env.CARBON_MCP_URL || process.env.CARBON_SERVER || DEFAULT_MCP_URL;
  const token = process.env.CARBON_TOKEN || '';
  const server = new URL(url).host;
  const client = new McpClient(url, token);
  await withRetries('initialize', () => client.initialize());
  const served = client.apiVersion;
  const tools = await withRetries('tools/list', () => toolName(client, ['trees.get', 'blobs.get']));
  const api = await entries(client, tools, 'api/');
  const entry = api.entries.find((e) => e.path === CLI_SOURCE.catalog);
  if (!entry) throw new Error(`${CLI_SOURCE.tree} has no ${CLI_SOURCE.catalog}`);
  const published = JSON.parse((await blob(client, tools, entry)).toString('utf8')).api_version ?? null;
  const drift = catalogDrift({ served, published, server });
  if (drift) throw new Error(drift);
  console.log(`catalog-drift: ${server} speaks Carbon MCP API ${served}, and ${CLI_SOURCE.catalog} on the trunk of ${CLI_SOURCE.tree} (revision ${api.revision}) is ${published}: no drift.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`catalog-drift: FAILED: ${err?.message ?? err}`);
    process.exit(1);
  });
}
