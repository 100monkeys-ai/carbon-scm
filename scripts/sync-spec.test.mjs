// Tests for how scripts/sync-spec.mjs reads a tool's answer, by the rule
// carbon-scm ITEM-17 set for the CLI (Carbon Forge ADR-0238 D4): the payload is
// the first text item, the text items after it are riders, shown, never hidden. Run: npm test (node --test). No network.
import assert from 'node:assert/strict';
import test from 'node:test';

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
