'use client';

import { useState } from 'react';

interface LaneConflictExample {
  id: 'disjoint' | 'section_collision' | 'resolved';
  label: string;
  laneName: string;
  baseTrunkRev: number;
  currentTrunkRev: number;
  status: 'landable' | 'conflict' | 'resolved';
  summary: string;
  payload: string;
}

const CONFLICT_EXAMPLES: LaneConflictExample[] = [
  {
    id: 'disjoint',
    label: 'Disjoint Lane (Landable)',
    laneName: 'agent/auth-scope-guard',
    baseTrunkRev: 410,
    currentTrunkRev: 414,
    status: 'landable',
    summary: 'Trunk advanced 4 revisions on unrelated paths; lane composes cleanly with 0 conflicts.',
    payload: JSON.stringify(
      {
        lane: 'agent/auth-scope-guard',
        composed_against_trunk_rev: 414,
        landable: true,
        conflicts: [],
        approvals_required: ['.landing-rules -> security-maintainers'],
      },
      null,
      2,
    ),
  },
  {
    id: 'section_collision',
    label: 'Section Collision (Fail-Closed)',
    laneName: 'agent/wal-compaction',
    baseTrunkRev: 410,
    currentTrunkRev: 414,
    status: 'conflict',
    summary: 'Trunk modified the same section targeted by the lane patch; landing refuses until resolved.',
    payload: JSON.stringify(
      {
        lane: 'agent/wal-compaction',
        composed_against_trunk_rev: 414,
        landable: false,
        conflicts: [
          {
            patch_id: '7e9f1a2b-3c4d-4e5f-8a9b-0c1d2e3f4a5b',
            kind: 'tree_entry_patch',
            path: 'src/wal/segment.rs',
            reason: 'Trunk rev 413 altered matching anchor context',
          },
        ],
      },
      null,
      2,
    ),
  },
  {
    id: 'resolved',
    label: 'Explicit Resolution Recorded',
    laneName: 'agent/wal-compaction',
    baseTrunkRev: 410,
    currentTrunkRev: 414,
    status: 'resolved',
    summary: 'Explicit resolution recorded via lanes.resolve; original patch stays preserved in history.',
    payload: JSON.stringify(
      {
        lane: 'agent/wal-compaction',
        composed_against_trunk_rev: 414,
        landable: true,
        conflicts: [],
        resolution_note: 'Merged trunk rev 413 bounds guard with lane compaction batching',
      },
      null,
      2,
    ),
  },
];

export function LaneConflictInspector() {
  const [selectedId, setSelectedId] = useState<LaneConflictExample['id']>('disjoint');
  const active = CONFLICT_EXAMPLES.find((item) => item.id === selectedId) ?? CONFLICT_EXAMPLES[0];

  return (
    <section
      aria-label="Interactive Lane Composition and Conflict Inspector"
      className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-6 text-zinc-100 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-wider text-emerald-400">
            Lane Composition &amp; Conflict Semantics
          </p>
          <h2 className="text-lg font-semibold text-white">
            Read-Time Composition Against Trunk (example)
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {CONFLICT_EXAMPLES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                selectedId === item.id
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/50'
                  : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-12">
        <div className="md:col-span-5 space-y-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 text-xs">
          <div className="flex items-center justify-between font-mono">
            <span className="text-zinc-400">Lane:</span>
            <span className="text-white">{active.laneName}</span>
          </div>
          <div className="flex items-center justify-between font-mono">
            <span className="text-zinc-400">Trunk Rev:</span>
            <span className="text-emerald-300">
              #{active.baseTrunkRev} → #{active.currentTrunkRev}
            </span>
          </div>
          <div className="flex items-center justify-between font-mono">
            <span className="text-zinc-400">State:</span>
            <span className="uppercase text-emerald-400">{active.status}</span>
          </div>
          <p className="pt-2 text-sm leading-relaxed text-zinc-300">{active.summary}</p>
        </div>

        <pre className="md:col-span-7 overflow-x-auto rounded-lg border border-zinc-800 bg-black/80 p-4 font-mono text-xs leading-relaxed text-emerald-200">
          <code>{active.payload}</code>
        </pre>
      </div>
    </section>
  );
}
