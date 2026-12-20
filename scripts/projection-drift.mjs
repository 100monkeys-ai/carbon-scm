#!/usr/bin/env node
/**
 * The projection drift check: carbon-scm.com redeploys when what it projects
 * from the record has moved, without waiting for a cut of this tree.
 *
 * The specification (scripts/sync-spec.mjs, from the carbon-scm workspace's
 * spec pages), the CLI guide, the API reference and the Carbon MCP API
 * catalog (scripts/sync-cli.mjs, from the trunk of repos/carbon-cli) are not
 * in this tree: they are projected at build time. A lane landed there changes
 * no byte here, so no push deploys it. Every build therefore records the
 * SHA-256 of its projection at /projection.sha256, and the deploy workflow's
 * schedule (every 30 minutes) syncs, hashes, reads the live digest, and builds
 * and deploys only when the two differ. A push or a manual dispatch always
 * deploys.
 *
 *   node scripts/projection-drift.mjs write    record the digest in public/projection.sha256
 *   node scripts/projection-drift.mjs decide   print the decision; with GITHUB_OUTPUT, set deploy=true|false
 *
 * Environment for `decide`: SITE_URL (the live site), EVENT (the GitHub event name).
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

/** The directories sync-spec and sync-cli write: the whole projection. */
export const PROJECTED = ['content/spec', 'content/docs/cli', 'content/docs/api', 'public/api', 'public/cli'];

/** Where a build records its projection's digest, served at /projection.sha256. */
export const DIGEST_FILE = 'public/projection.sha256';

async function walk(root, rel) {
  let names;
  try {
    names = await fs.readdir(path.join(root, rel), { withFileTypes: true });
  } catch (err) {
    if (err?.code === 'ENOENT') return [];
    throw err;
  }
  const out = [];
  for (const d of names) {
    const child = `${rel}/${d.name}`;
    if (d.isDirectory()) out.push(...(await walk(root, child)));
    else if (d.isFile()) out.push(child);
  }
  return out;
}

/**
 * The SHA-256, hex, of every projected file under `root`: each path, its
 * length and its bytes, in path order, so a renamed, added, removed or edited
 * file moves it and nothing else does.
 */
export async function projectionDigest(root) {
  const files = (await Promise.all(PROJECTED.map((dir) => walk(root, dir)))).flat().sort();
  const hash = createHash('sha256');
  for (const rel of files) {
    const bytes = await fs.readFile(path.join(root, rel));
    hash.update(`${rel}\0${bytes.length}\0`);
    hash.update(bytes);
  }
  return hash.digest('hex');
}

/**
 * Whether this run deploys. A push (a cut of this tree) or a dispatch always
 * does; a scheduled run does when the live site serves another projection,
 * or names none.
 */
export function deployDecision({ event, local, live }) {
  if (event !== 'schedule') return { deploy: true, reason: `a ${event} always deploys` };
  if (!live) return { deploy: true, reason: `the live site names no projection; deploying ${local}` };
  if (live !== local) return { deploy: true, reason: `the projection moved: live ${live}, now ${local}` };
  return { deploy: false, reason: `the live site already serves projection ${local}` };
}

async function liveDigest(siteUrl) {
  try {
    const res = await fetch(new URL('/projection.sha256', siteUrl), { cache: 'no-store' });
    if (!res.ok) return null;
    const text = (await res.text()).trim();
    return /^[0-9a-f]{64}$/.test(text) ? text : null;
  } catch {
    return null;
  }
}

async function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const mode = process.argv[2];
  const local = await projectionDigest(root);
  if (mode === 'write') {
    await fs.writeFile(path.join(root, DIGEST_FILE), `${local}\n`);
    console.log(`projection-drift: recorded projection ${local} in ${DIGEST_FILE}`);
    return;
  }
  if (mode === 'decide') {
    const siteUrl = process.env.SITE_URL;
    if (!siteUrl) throw new Error('SITE_URL names the live site');
    const event = process.env.EVENT || 'workflow_dispatch';
    const { deploy, reason } = deployDecision({ event, local, live: await liveDigest(siteUrl) });
    console.log(`projection-drift: ${deploy ? 'deploy' : 'no deploy'}: ${reason}`);
    if (process.env.GITHUB_OUTPUT) await fs.appendFile(process.env.GITHUB_OUTPUT, `deploy=${deploy}\n`);
    return;
  }
  throw new Error('usage: projection-drift.mjs write|decide');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`projection-drift: FAILED: ${err?.message ?? err}`);
    process.exit(1);
  });
}
