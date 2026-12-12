'use client';

import { useState } from 'react';

// A real commit: the cut that published this page's API catalog work, rendered by
// Carbon into the public mirror github.com/100monkeys-ai/carbon-cli, and the
// verification its CI ran on it. Nothing here is mocked.
const COMMIT_SHA = 'aef5465d0e777e7fdd9b005b18c981198c53f42d';
const COMMIT_URL = `https://github.com/100monkeys-ai/carbon-cli/commit/${COMMIT_SHA}`;

const LOG = `$ git log -1 ${COMMIT_SHA.slice(0, 7)}   # trimmed
commit ${COMMIT_SHA}
Date:   Fri Dec 11 07:31:18 2026 +0000

    lane api/released-catalogs: api: one catalog file in repos/carbon-cli,
    each released version sealed by its cut (ADR-0004 D6 as revised). …

    Carbon-Changeset: 7d8b78ce-a74a-422e-894c-6f8a7eaaa279
    Carbon-Tree-Revision: 81
    Carbon-Seal: 695f27d3d527b9a0ea3016032c89baf6aa91df13b1f9babda97d21a5e39f0e82
    Carbon-Manifest: a2206d0349b800114a1b036ffe86ff83197336d8f97e7a693b303160e8815fcd`;

const VERIFY = `$ carbon seal verify . --commit commit.txt
ok   commit: carries the Carbon-Changeset trailer
ok   commit: carries the Carbon-Tree-Revision trailer
ok   commit: carries the Carbon-Seal trailer
ok   commit: carries the Carbon-Manifest trailer
ok   commit: Carbon-Manifest equals the manifest digest
ok   commit: its tree is the directory's git tree`;

const TRAILERS = [
  { name: 'Carbon-Changeset', body: 'The landing in the record this commit was rendered from: one atomic changeset, with its intent and actor.' },
  { name: 'Carbon-Tree-Revision', body: 'The revision of the code tree in the record. Git history is derived from these, never the other way round.' },
  { name: 'Carbon-Seal', body: 'The seal of the cut: a link in a hash chain that covers every cut before it, signed by the server.' },
  { name: 'Carbon-Manifest', body: 'The SHA-256 of the tree’s manifest. Anyone can recompute it from the files, offline, with no account.' },
];

export function PhenotypeProof() {
  const [verified, setVerified] = useState(false);
  return (
    <section aria-label="A real rendered commit, verified" className="space-y-5">
      <div className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">Git is a phenotype</p>
        <h2 className="text-3xl font-bold tracking-tight text-white">Your git tools keep working. They just stop being the truth.</h2>
        <p className="max-w-3xl text-zinc-300">
          Every cut renders an ordinary git commit and pushes it, fast-forward only, to GitHub or any remote, so CI,
          code review and deploys run as they do today. This is a real commit from the{' '}
          <a href={COMMIT_URL} className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300" target="_blank" rel="noreferrer">
            carbon-cli mirror
          </a>
          , rendered from the{' '}
          <a href="https://100monkeys-ai.carbonforge.dev/carbon-scm/files/repos/carbon-cli" className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300" target="_blank" rel="noreferrer">
            code tree in the public record
          </a>
          .
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-3">
          <pre className="overflow-x-auto rounded-xl border border-zinc-800 bg-black/60 p-4 font-mono text-[12px] leading-relaxed text-zinc-300">
            {LOG}
          </pre>
          <div className="rounded-xl border border-emerald-500/40 bg-black/60">
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2">
              <span className="font-mono text-xs font-semibold text-emerald-300">offline, no account, no server</span>
              <button
                type="button"
                onClick={() => setVerified(true)}
                disabled={verified}
                className="rounded-md bg-emerald-500 px-3 py-1 font-mono text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
              >
                {verified ? 'verified' : '▶ carbon seal verify'}
              </button>
            </div>
            <pre className="min-h-[9.5rem] overflow-x-auto p-4 font-mono text-[12px] leading-relaxed text-emerald-300">
              {verified ? VERIFY : '$ '}
            </pre>
          </div>
          <p className="text-xs text-zinc-400">
            The output is from the mirror&apos;s own CI run on this commit, which repeats the check on every push.
          </p>
        </div>
        <ul className="space-y-3">
          {TRAILERS.map((t) => (
            <li key={t.name} className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
              <p className="font-mono text-xs font-semibold text-emerald-300">{t.name}</p>
              <p className="mt-1 text-sm leading-relaxed text-zinc-300">{t.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
