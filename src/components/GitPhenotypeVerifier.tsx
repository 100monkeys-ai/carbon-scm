'use client';

import { useState } from 'react';

type VerificationStep = 'render' | 'trailers' | 'verify';

const STEPS: Record<
  VerificationStep,
  {
    title: string;
    command: string;
    explanation: string;
    output: string;
  }
> = {
  render: {
    title: '1. Deterministic Git Archive Render',
    command: 'archives.render({ tree: "repos/carbon-scm-site", cut: "v0.1.0-alpha" })',
    explanation:
      'Derives standard Git blob, tree, commit, and tag objects deterministically from the sealed record and updates refs/heads/main and nn/v0.1.0-alpha.',
    output: [
      'status: rendered',
      'ref_updated: refs/heads/main (fast-forward)',
      'tag_created: nn/v0.1.0-alpha',
      'commit_sha1: 9d4e7f2a1b8c3d6e5f4a3b2c1d0e9f8a7b6c5d4e',
    ].join('\n'),
  },
  trailers: {
    title: '2. SEAL Provenance Trailers on Commit',
    command: 'git log -n 1 --format=fuller',
    explanation:
      'Every rendered commit embeds cryptographic provenance trailers linking the Git SHA-1 phenotype back to its changeset, tree revision, seal, and manifest.',
    output: [
      'Carbon-Changeset: 5fa45057-3a66-4b88-9a42-83f3b495c7f1',
      'Carbon-Tree-Revision: 61',
      'Carbon-Seal: 72d00ffbc69a8f627ce32a26a7b94b90f0df9481ac0d28d9171514863556c5ed',
      'Carbon-Manifest: 2d4107bb069645933545637873f24e15e57938ee8f9397fc83f96086cb10f3ff',
    ].join('\n'),
  },
  verify: {
    title: '3. Independent Chain & Archive Verification',
    command: 'archives.verify({ tree: "repos/carbon-scm-site", cut: "v0.1.0-alpha" })',
    explanation:
      'Re-renders the chain from empty state and checks that every commit, tree, parent, and tag matches cached archive state with zero divergence.',
    output: [
      'archive_status: identical',
      'chain_valid: true',
      'conflict: null',
    ].join('\n'),
  },
};

export function GitPhenotypeVerifier() {
  const [step, setStep] = useState<VerificationStep>('render');
  const current = STEPS[step];

  return (
    <section
      aria-label="Git Phenotype and SEAL Verification Walkthrough"
      className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-6 text-zinc-100 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
        <span className="font-mono text-xs uppercase tracking-wider text-emerald-400">
          Git as a Phenotype · SEAL Verification
        </span>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(STEPS) as VerificationStep[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setStep(key)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                step === key
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/50'
                  : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
              }`}
            >
              {STEPS[key].title}
            </button>
          ))}
        </div>
      </div>

      <p className="text-sm leading-relaxed text-zinc-300">{current.explanation}</p>

      <div className="grid gap-4 md:grid-cols-2">
        <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-900/70 p-4 font-mono text-xs text-zinc-200">
          <code>{current.command}</code>
        </pre>
        <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-black/80 p-4 font-mono text-xs text-emerald-200">
          <code>{current.output}</code>
        </pre>
      </div>
    </section>
  );
}
