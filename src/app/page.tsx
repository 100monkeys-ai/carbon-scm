'use client';

import { useState } from 'react';

const PROOF_SCENARIOS = {
  record: {
    label: 'The Record',
    mcpCall: 'trees.apply_patch({ path: "repos/engine", lane: "agent-auth-42", intent: "enforce token expiry check" })',
    resultSummary: 'Zero clone required · Composed over trunk rev #1084 · SEAL hash verified',
    gitPhenotype: [
      'commit 8f3c19b4d2a109e7f6b5c4d3e2f1a0b9c8d7e6f5',
      'Author: 33333333-3333-4333-8333-333333333333 <33333333-3333-4333-8333-333333333333@users.noreply.carbonforge.dev> 1792196970 +0000',
      'Committer: Carbon Forge <archive@users.noreply.carbonforge.dev> 1792196970 +0000',
      '',
      '    lane agent-auth-42: enforce token expiry check',
      '',
      '    Carbon-Changeset: cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      '    Carbon-Tree-Revision: 42',
      '    Carbon-Seal: abab...ab (64 hex)',
      '    Carbon-Manifest: 5f5f...5f (64 hex)',
    ].join('\n'),
  },
  lanes: {
    label: 'Lanes',
    mcpCall: 'lanes.land({ label: "agent-auth-42", intent: "add session revocation guard" })',
    resultSummary: 'Composed live against trunk · Disjoint patch sections · 0 merge queue blocks',
    gitPhenotype: [
      'commit 4b91e02a7c5d3e1f8a6b5c4d3e2f1a0b9c8d7e6f',
      'Parent: 8f3c19b4d2a109e7f6b5c4d3e2f1a0b9c8d7e6f5',
      '',
      '    lane agent-auth-42: add session revocation guard',
      '',
      '    Carbon-Changeset: dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      '    Carbon-Tree-Revision: 43',
      '    Carbon-Seal: c1c1...c1 (64 hex)',
      '    Carbon-Manifest: 7a7a...7a (64 hex)',
    ].join('\n'),
  },
  cuts: {
    label: 'Cuts',
    mcpCall: 'snapshots.cut({ name: "release-2026.12.10" })',
    resultSummary: 'Atomic workspace snapshot · Immutable cut name · Predecessor seal chained',
    gitPhenotype: [
      'tag nn/release-2026.12.10',
      'Tagger: 22222222-2222-4222-8222-222222222222 <22222222-2222-4222-8222-222222222222@users.noreply.carbonforge.dev> 1792197000 +0000',
      '',
      'Cut release-2026.12.10',
      '',
      'Carbon-Snapshot: 33333333-3333-4333-8333-333333333333',
      'Carbon-Snapshot-Seal: cdcd...cd (64 hex)',
    ].join('\n'),
  },
} as const;

export function RecordLaneCutProof() {
  const [activeKey, setActiveKey] = useState<keyof typeof PROOF_SCENARIOS>('record');
  const current = PROOF_SCENARIOS[activeKey];

  return (
    <section aria-label="Interactive Record to Git Phenotype Proof" className="rounded-xl border p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider">
          Live Substrate → Git Phenotype Proof
        </span>
        <div className="flex gap-2">
          {(Object.keys(PROOF_SCENARIOS) as Array<keyof typeof PROOF_SCENARIOS>).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveKey(key)}
              className={`px-3 py-1 rounded-md text-xs font-medium border ${
                activeKey === key ? 'font-bold underline' : 'opacity-75'
              }`}
            >
              {PROOF_SCENARIOS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border p-4 space-y-2">
          <div className="text-xs font-mono opacity-70">1. Relational Call (MCP / API)</div>
          <pre className="text-xs font-mono overflow-x-auto whitespace-pre-wrap">{current.mcpCall}</pre>
          <p className="text-xs font-medium pt-1">{current.resultSummary}</p>
        </div>

        <div className="rounded-lg border p-4 space-y-2">
          <div className="text-xs font-mono opacity-70">2. Rendered Git Phenotype & SEAL Trailers</div>
          <pre className="text-xs font-mono overflow-x-auto whitespace-pre-wrap">{current.gitPhenotype}</pre>
        </div>
      </div>
    </section>
  );
}
