'use client';

import { useState } from 'react';

interface ComparisonRow {
  dimension: string;
  gitModel: string;
  carbonScmModel: string;
}

const ROWS: ComparisonRow[] = [
  {
    dimension: 'State Model',
    gitModel: 'Snapshot/commit DAG over working-tree clones and file diffs',
    carbonScmModel: 'Relational record of trees, blobs, pages, atoms & semantic graph with atomic changesets',
  },
  {
    dimension: 'Agent Access',
    gitModel: 'Requires full or partial git clone and local working tree checkout',
    carbonScmModel: 'Direct remote slice reads, AST/symbol queries, and surgical patches over MCP/API',
  },
  {
    dimension: 'Parallel Work',
    gitModel: 'Long-lived branches, manual rebases, and serialized merge queues',
    carbonScmModel: 'Live patch lanes composed fresh against trunk on read with explicit conflict resolution',
  },
  {
    dimension: 'Releases & Rollbacks',
    gitModel: 'Single-branch tags and history-rewriting force pushes',
    carbonScmModel: 'Atomic sealed workspace cuts (nn-snap/2) with notes and forward-only reverts',
  },
  {
    dimension: 'External Git & CI',
    gitModel: 'Native Git protocol and CI runners',
    carbonScmModel: 'Byte-for-byte deterministic Git commit/tag phenotype with Carbon-Seal & Carbon-Manifest trailers',
  },
];

export function GitVsCarbonComparison() {
  const [filter, setFilter] = useState<'all' | 'agents' | 'governance'>('all');

  const visibleRows = ROWS.filter((row) => {
    if (filter === 'agents') {
      return row.dimension === 'Agent Access' || row.dimension === 'Parallel Work' || row.dimension === 'State Model';
    }
    if (filter === 'governance') {
      return row.dimension === 'Releases & Rollbacks' || row.dimension === 'External Git & CI';
    }
    return true;
  });

  return (
    <section
      aria-label="Git vs Carbon SCM Architectural Comparison"
      className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-6 text-zinc-100 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-wider text-emerald-400">
            Architectural Shift
          </p>
          <h2 className="text-lg font-semibold text-white">
            Git Clones &amp; Branches vs. Carbon SCM Relational Substrate
          </h2>
        </div>
        <div className="flex gap-2">
          {(['all', 'agents', 'governance'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition ${
                filter === tab
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/50'
                  : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
              }`}
            >
              {tab === 'all' ? 'All Dimensions' : tab === 'agents' ? 'Agent Concurrency' : 'Cuts & Git Phenotype'}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-zinc-800 font-mono text-zinc-400">
              <th className="py-2.5 pr-4">Dimension</th>
              <th className="py-2.5 px-4">Traditional Git Model</th>
              <th className="py-2.5 pl-4 text-emerald-300">Carbon SCM Model</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {visibleRows.map((row) => (
              <tr key={row.dimension} className="align-top">
                <td className="py-3 pr-4 font-semibold text-white whitespace-nowrap">{row.dimension}</td>
                <td className="py-3 px-4 text-zinc-300">{row.gitModel}</td>
                <td className="py-3 pl-4 text-emerald-100">{row.carbonScmModel}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
