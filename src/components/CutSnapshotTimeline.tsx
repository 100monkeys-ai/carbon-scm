'use client';

import { useState } from 'react';

interface CutRelease {
  cut: string;
  snapshotVersion: string;
  trunkRev: number;
  changesetsCount: number;
  manifestSha256: string;
  archiveTag: string;
  notesSummary: string;
}

const CUT_RELEASES: CutRelease[] = [
  {
    cut: 'cut-2026.12.10-01',
    snapshotVersion: 'nn-snap/2',
    trunkRev: 61,
    changesetsCount: 4,
    manifestSha256: '72d00ffbc69a8f627ce32a26a7b94b90f0df9481ac0d28d9171514863556c5ed',
    archiveTag: 'nn/cut-2026.12.10-01',
    notesSummary: 'Initial Fumadocs routes (/manifesto, /primitives, /spec, /protocol, /licensing, /quickstart) and shared navigation chrome.',
  },
  {
    cut: 'cut-2026.12.10-02',
    snapshotVersion: 'nn-snap/2',
    trunkRev: 63,
    changesetsCount: 6,
    manifestSha256: 'ae01a00718a2cf69bb45d8229df9471ab27030f6fd45f94e84ae8a3a10109940',
    archiveTag: 'nn/cut-2026.12.10-02',
    notesSummary: 'Added LaneConflictInspector and GitPhenotypeVerifier plus deep-dive lane and cut documentation.',
  },
  {
    cut: 'cut-2026.12.10-03',
    snapshotVersion: 'nn-snap/2',
    trunkRev: 65,
    changesetsCount: 8,
    manifestSha256: 'e5a4c5d814da135d51a70d70be5fcd75034cf3f29b50be67e7d9d1b7e8fc0993',
    archiveTag: 'nn/cut-2026.12.10-03',
    notesSummary: 'Added Postgres compose setup, Git phenotype trailer CI workflow, and scoped execution token guide.',
  },
];

export function CutSnapshotTimeline() {
  const [selectedCut, setSelectedCut] = useState<string>(CUT_RELEASES[2].cut);
  const current = CUT_RELEASES.find((item) => item.cut === selectedCut) ?? CUT_RELEASES[2];

  return (
    <section
      aria-label="Interactive Cut Snapshot and Release Notes Timeline"
      className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-6 text-zinc-100 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-wider text-emerald-400">
            Sealed Cuts &amp; Release Notes
          </p>
          <h2 className="text-lg font-semibold text-white">
            Immutable Workspace Cuts → Git Archive Tags
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {CUT_RELEASES.map((release) => (
            <button
              key={release.cut}
              type="button"
              onClick={() => setSelectedCut(release.cut)}
              className={`rounded-md px-3 py-1.5 font-mono text-xs transition ${
                selectedCut === release.cut
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/50'
                  : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
              }`}
            >
              {release.cut}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-12">
        <div className="md:col-span-5 space-y-2 rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 font-mono text-xs">
          <div className="flex justify-between">
            <span className="text-zinc-400">Schema:</span>
            <span className="text-emerald-300">{current.snapshotVersion}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Trunk Revision:</span>
            <span className="text-white">#{current.trunkRev}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Changesets:</span>
            <span className="text-white">{current.changesetsCount}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Git Phenotype Tag:</span>
            <span className="text-emerald-300">{current.archiveTag}</span>
          </div>
          <p className="pt-3 font-sans text-sm leading-relaxed text-zinc-300">
            {current.notesSummary}
          </p>
        </div>

        <pre className="md:col-span-7 overflow-x-auto rounded-lg border border-zinc-800 bg-black/80 p-4 font-mono text-xs leading-relaxed text-emerald-200">
          <code>{JSON.stringify(current, null, 2)}</code>
        </pre>
      </div>
    </section>
  );
}
