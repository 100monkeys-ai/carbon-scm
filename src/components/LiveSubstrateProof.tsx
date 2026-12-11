'use client';

import { useState } from 'react';

const AGENTS = [
  { lane: 'agent-auth', patch: 'src/auth/session.ts: refreshToken() → rotateToken()' },
  { lane: 'agent-docs', patch: 'pages/guides/auth: § Token rotation added' },
  { lane: 'agent-tests', patch: 'tests/auth/session.test.ts: rotation test upserted' },
];

export function LiveSubstrateProof() {
  const [landed, setLanded] = useState(false);

  return (
    <section aria-label="Substrate proof (interactive example)" className="grid gap-4 md:grid-cols-2">
      <div className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-5 space-y-3">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">The record &amp; lanes</p>
        <p className="font-mono text-xs text-zinc-400">trunk@rev_412</p>
        <ul className="space-y-2">
          {AGENTS.map((a) => (
            <li key={a.lane} className="rounded-lg border border-zinc-800 p-3">
              <div className="font-mono text-xs text-emerald-300">lane: {a.lane}</div>
              <div className="font-mono text-xs text-zinc-300">{a.patch}</div>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setLanded(true)}
          disabled={landed}
          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
        >
          {landed ? 'Landed as changeset_889' : 'lanes.land → trunk'}
        </button>
      </div>
      <div className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-5 space-y-3">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">The Git phenotype</p>
        {landed ? (
          <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-zinc-300">{`commit 9f4e2a1 (main, tag: nn/rev-413)

    auth: rotate session tokens

    Carbon-Changeset: changeset_889
    Carbon-Tree-Revision: 413
    Carbon-Seal: nn-seal/2:sha256:…
    Carbon-Manifest: sha256:…`}</pre>
        ) : (
          <p className="text-sm text-zinc-400">Nothing to render until the lanes land. Git is derived from the record, never written to directly.</p>
        )}
      </div>
    </section>
  );
}
