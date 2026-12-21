#!/usr/bin/env node
/**
 * The one-time bootstrap of the specification's tool sections (carbon-scm
 * ADR-0009, Update of 2026-12-20, second; zaru ITEM-1057).
 *
 * Each SCM tool is stated in the specification by a section: its description
 * as the catalog carries it, its argument table, and a fenced `carbon-tool`
 * block holding the tool exactly, which is normative. This script writes
 * those sections from a catalog once, so the specification starts as exactly
 * what is served; scripts/spec-catalog.mjs over them must reproduce that
 * catalog's catalog_sha256. After that, the specification is the source and
 * this script is not run again.
 *
 * Usage: node scripts/spec-tools-bootstrap.mjs <catalog.json> [out-dir]
 *   writes <out-dir>/<tool>.md, one section per tool (default: stdout).
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { escapeAngles } from './sync-spec.mjs';
import { sortKeys, typeOf } from './sync-cli.mjs';

/** The fence tag of a tool's normative block. */
export const TOOL_FENCE = 'carbon-tool';

const cell = (s) => escapeAngles(String(s ?? '').replace(/\s+/g, ' ').replace(/(?<!\\)\|/g, '\\|').trim());

/** An enum longer than this reads as its size in a table; the block keeps every value. */
export const TABLE_ENUM_MAX = 8;

/** A schema's type as an argument table writes it: `typeOf`, with a long enum as its size. */
export function tableType(s) {
  if (!s || typeof s !== 'object') return '';
  if (Array.isArray(s.enum) && s.enum.length > TABLE_ENUM_MAX) return `one of ${s.enum.length} values`;
  if (s.type === 'array' && s.items && Array.isArray(s.items.enum) && s.items.enum.length > TABLE_ENUM_MAX) {
    return `${tableType(s.items)}[]`;
  }
  return typeOf(s);
}

/** The argument table rows of an input schema: [name, type, required, default, meaning]. */
export function argumentRows(inputSchema) {
  const props = inputSchema?.properties ?? {};
  const required = new Set(inputSchema?.required ?? []);
  return Object.keys(props)
    .sort()
    .map((name) => [
      name,
      tableType(props[name]) || 'any',
      required.has(name) ? 'yes' : 'no',
      props[name]?.default === undefined ? '—' : `\`${JSON.stringify(props[name].default)}\``,
      props[name]?.description ?? '',
    ]);
}

/** A tool's section: heading, description, argument table and its normative block. */
export function toolSection(tool, level = 4) {
  const rows = argumentRows(tool.inputSchema);
  const table = rows.length
    ? [
        '| Argument | Type | Required | Default | Meaning |',
        '| --- | --- | --- | --- | --- |',
        ...rows.map(([n, t, r, d, m]) => `| \`${n}\` | ${cell(t)} | ${r} | ${d} | ${cell(m)} |`),
      ].join('\n')
    : 'It takes no arguments.';
  return [
    `${'#'.repeat(level)} \`${tool.name}\``,
    '',
    tool.description ?? '',
    '',
    table,
    '',
    `\`\`\`${TOOL_FENCE}`,
    JSON.stringify(sortKeys(tool), null, 2),
    '```',
  ].join('\n');
}

async function main() {
  const [file, out] = process.argv.slice(2);
  if (!file) throw new Error('usage: spec-tools-bootstrap.mjs <catalog.json> [out-dir]');
  const catalog = JSON.parse(await fs.readFile(file, 'utf8'));
  for (const tool of catalog.tools ?? []) {
    const md = `${toolSection(tool)}\n`;
    if (out) {
      await fs.mkdir(out, { recursive: true });
      await fs.writeFile(path.join(out, `${tool.name}.md`), md);
    } else process.stdout.write(`${md}\n`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`spec-tools-bootstrap: FAILED: ${err?.message ?? err}`);
    process.exit(1);
  });
}
