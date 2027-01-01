// Tests for how scripts/sync-spec.mjs reads a tool's answer, by the rule
// carbon-scm ITEM-17 set for the CLI (Carbon Forge ADR-0238 D4): the payload is
// the first text item, the text items after it are riders, shown, never hidden. Run: npm test (node --test). No network.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import * as sync from './sync-spec.mjs';
import { toolPayload, toolRiders } from './sync-spec.mjs';

const page = { path: 'spec', title: 'The Carbon SCM Specification', body_md: '# Spec' };

test('a reply of one text item is its JSON', () => {
  assert.deepEqual(toolPayload('pages.read', { content: [{ type: 'text', text: JSON.stringify(page) }] }), page);
});

test("a seat token's reply carries a working-set item beside the payload, and the payload is still read", () => {
  const result = {
    content: [
      { type: 'text', text: JSON.stringify(page) },
      { type: 'text', text: JSON.stringify({ _working_on: { items: ['zaru/ITEM-722'], more: 0 } }) },
    ],
  };
  assert.deepEqual(toolPayload('pages.read', result), page);
});

test('the riders are the text items after the first, and are kept to be shown', () => {
  const rider = JSON.stringify({ _working_on: { items: [], more: 0 } });
  const result = { content: [{ type: 'text', text: '{}' }, { type: 'image', data: 'x' }, { type: 'text', text: rider }] };
  assert.deepEqual(toolRiders(result), [rider]);
  assert.deepEqual(toolRiders({ content: [{ type: 'text', text: '{}' }] }), []);
});

test('an error reply with a rider throws with the first item only', () => {
  const result = {
    isError: true,
    content: [
      { type: 'text', text: 'No tree at repos/x.' },
      { type: 'text', text: JSON.stringify({ _working_on: { items: [], more: 0 } }) },
    ],
  };
  assert.throws(() => toolPayload('trees.get', result), (e) => e.message === 'trees.get: No tree at repos/x.');
});

test('structuredContent wins when the server sends it', () => {
  assert.deepEqual(toolPayload('pages.read', { structuredContent: page, content: [] }), page);
});

test('an error reply throws with its text', () => {
  assert.throws(() => toolPayload('pages.read', { isError: true, content: [{ type: 'text', text: 'Page not found.' }] }), /pages\.read: Page not found\./);
});

test('a reply with no JSON payload throws', () => {
  assert.throws(() => toolPayload('pages.read', { content: [{ type: 'text', text: 'not json' }] }), /pages\.read: the tool answered no JSON/);
});

// carbon-scm ITEM-46: a deploy's status shows a failed job's annotations, and
// a failed sync left only "Process completed with exit code 1." there.
test('in a GitHub Actions run a failure is also one ::error line, every line of its message in it', () => {
  const message = 'the specification states no catalog:\n- lanes.create: 100% wrong\r\n- lanes.land: no block';
  assert.deepEqual(sync.failureLines('sync-cli', message, { GITHUB_ACTIONS: 'true' }), [
    `sync-cli: FAILED: ${message}`,
    '::error title=sync-cli::sync-cli: FAILED: the specification states no catalog:%0A- lanes.create: 100%25 wrong%0D%0A- lanes.land: no block',
  ]);
});

test('anywhere else a failure is its message alone', () => {
  assert.deepEqual(sync.failureLines('sync-cli', 'no', {}), ['sync-cli: FAILED: no']);
});

/** A script run as a program in an empty folder, where it fails before it reads anything over the network. */
const failing = (script, env) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-'));
  try {
    const file = path.join(path.dirname(fileURLToPath(import.meta.url)), script);
    return spawnSync(process.execPath, [file], { cwd: dir, encoding: 'utf8', env: { ...process.env, CARBON_TOKEN: '', ...env } });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};

test('both sync programs annotate their failure in a GitHub Actions run, and only there', () => {
  for (const [script, env, cause] of [
    ['sync-spec', { CARBON_MCP_URL: 'not a url' }, 'Invalid URL'],
    ['sync-cli', {}, 'run sync-spec first'],
  ]) {
    const inActions = failing(`${script}.mjs`, { ...env, GITHUB_ACTIONS: 'true' });
    assert.equal(inActions.status, 1, inActions.stderr);
    const errors = inActions.stderr.split('\n').filter((l) => l.startsWith('::error '));
    assert.equal(errors.length, 1, inActions.stderr);
    assert.ok(errors[0].startsWith(`::error title=${script}::${script}: FAILED: `) && errors[0].includes(cause), errors[0]);

    const elsewhere = failing(`${script}.mjs`, { ...env, GITHUB_ACTIONS: '' });
    assert.equal(elsewhere.status, 1, elsewhere.stderr);
    assert.ok(elsewhere.stderr.includes(`${script}: FAILED: `) && elsewhere.stderr.includes(cause), elsewhere.stderr);
    assert.doesNotMatch(elsewhere.stderr, /^::error/m);
  }
});
