'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type Kind = 'cmd' | 'out' | 'err' | 'ok' | 'note';

interface Line {
  kind: Kind;
  who?: string;
  text: string;
}

interface Score {
  label: string;
  git: string;
  carbon: string;
}

interface Scenario {
  id: string;
  tab: string;
  title: string;
  setup: string;
  git: Line[];
  carbon: Line[];
  score: Score[];
  takeaway: string;
}

const SCENARIOS: Scenario[] = [
  {
    id: 'race',
    tab: 'Three agents, one repo',
    title: 'Three agents fix things in the same repo in the same minute',
    setup:
      'Agent A extends the session timeout, agent B documents token rotation, agent C shortens the same timeout A just changed.',
    git: [
      { kind: 'cmd', who: 'A', text: 'git clone git@github.com:acme/app.git' },
      { kind: 'out', text: 'Receiving objects: 100% (1204311/1204311), 2.31 GiB, done.' },
      { kind: 'cmd', who: 'B', text: 'git clone git@github.com:acme/app.git' },
      { kind: 'out', text: 'Receiving objects: 100% (1204311/1204311), 2.31 GiB, done.' },
      { kind: 'cmd', who: 'C', text: 'git clone git@github.com:acme/app.git' },
      { kind: 'out', text: 'Receiving objects: 100% (1204311/1204311), 2.31 GiB, done.' },
      { kind: 'cmd', who: 'A', text: 'git commit -am "auth: extend session timeout to 30m" && git push' },
      { kind: 'ok', text: '   9f4e2a1..3c7d0b2  main -> main' },
      { kind: 'cmd', who: 'B', text: 'git commit -am "docs: token rotation" && git push' },
      { kind: 'err', text: ' ! [rejected]        main -> main (fetch first)' },
      { kind: 'err', text: "error: failed to push some refs to 'github.com:acme/app.git'" },
      { kind: 'cmd', who: 'B', text: 'git pull --rebase && git push' },
      { kind: 'ok', text: '   3c7d0b2..a81f4c9  main -> main' },
      { kind: 'cmd', who: 'C', text: 'git commit -am "auth: shorten session TTL to 20m" && git push' },
      { kind: 'err', text: ' ! [rejected]        main -> main (fetch first)' },
      { kind: 'cmd', who: 'C', text: 'git pull --rebase' },
      { kind: 'err', text: 'CONFLICT (content): Merge conflict in src/auth/session.ts' },
      { kind: 'err', text: 'error: could not apply 5be2d17... auth: shorten session TTL to 20m' },
      { kind: 'note', text: '# C now has <<<<<<< markers in its working copy, and no record of why A changed the line.' },
    ],
    carbon: [
      { kind: 'cmd', who: 'A', text: 'carbon lane create fix/session-timeout' },
      { kind: 'cmd', who: 'A', text: 'carbon patch -t repos/app --lane fix/session-timeout --intent "auth: extend session timeout to 30m" --replace src/auth/session.ts --old "TIMEOUT_MIN = 15" --new "TIMEOUT_MIN = 30"' },
      { kind: 'cmd', who: 'B', text: 'carbon lane create docs/token-rotation' },
      { kind: 'cmd', who: 'B', text: 'carbon patch -t repos/app --lane docs/token-rotation --intent "docs: token rotation" --upsert docs/auth.md=@auth.md' },
      { kind: 'cmd', who: 'C', text: 'carbon lane create fix/session-ttl' },
      { kind: 'cmd', who: 'C', text: 'carbon patch -t repos/app --lane fix/session-ttl --intent "auth: shorten session TTL to 20m" --replace src/auth/session.ts --old "TIMEOUT_MIN = 15" --new "TIMEOUT_MIN = 20"' },
      { kind: 'note', text: '# No clone, no checkout: each patch is one call, stored on its lane.' },
      { kind: 'cmd', who: 'A', text: 'carbon lane land fix/session-timeout --intent "auth: extend session timeout to 30m"' },
      { kind: 'ok', text: 'changeset_id: 6c1f0e52-…   entity_count: 1' },
      { kind: 'cmd', who: 'B', text: 'carbon lane land docs/token-rotation --intent "docs: token rotation"' },
      { kind: 'ok', text: 'changeset_id: 91ad7b30-…   entity_count: 1' },
      { kind: 'note', text: '# B never retries: a landing replays the lane onto the trunk as it is now.' },
      { kind: 'cmd', who: 'C', text: 'carbon lane land fix/session-ttl --intent "auth: shorten session TTL to 20m"' },
      { kind: 'err', text: '# refused whole, nothing written: 1 conflict in repos/app src/auth/session.ts' },
      { kind: 'cmd', who: 'C', text: 'carbon lane conflicts fix/session-ttl' },
      { kind: 'out', text: '# the patch, the trunk now, and the changeset that moved it, with its intent:' },
      { kind: 'out', text: '#   lane fix/session-timeout: "auth: extend session timeout to 30m"' },
    ],
    score: [
      { label: 'Repository data copied', git: '6.9 GiB (3 clones)', carbon: '0 bytes' },
      { label: 'Rejected pushes and retries', git: '3', carbon: '0' },
      { label: 'Conflict markers in files', git: '1 file', carbon: 'none: the conflict is named, with both intents' },
    ],
    takeaway:
      'Git makes every agent copy the repository and race for main. Carbon keeps one record on the server: agents send changes, landings replay onto the trunk as it stands, and a real conflict comes back as a question with both intents, not as markers in a file.',
  },
  {
    id: 'atomic',
    tab: 'One change, two repos',
    title: 'An API field and the UI that reads it, in two repositories',
    setup: 'An agent renames a field in the API and updates the web app that reads it. Both must ship together or not at all.',
    git: [
      { kind: 'cmd', who: 'agent', text: 'git clone git@github.com:acme/api.git && git clone git@github.com:acme/web.git' },
      { kind: 'cmd', who: 'agent', text: 'cd api && git checkout -b rename-plan-field && git commit -am "api: plan → tier" && git push -u origin HEAD' },
      { kind: 'cmd', who: 'agent', text: 'gh pr create --title "api: plan → tier"' },
      { kind: 'cmd', who: 'agent', text: 'cd ../web && git checkout -b rename-plan-field && git commit -am "web: read tier" && git push -u origin HEAD' },
      { kind: 'cmd', who: 'agent', text: 'gh pr create --title "web: read tier (merge after api#412!)"' },
      { kind: 'note', text: '# Two PRs, two reviews, two merge times. The coupling lives in a PR title.' },
      { kind: 'ok', text: '✓ api#412 merged 14:02  → deployed 14:09' },
      { kind: 'err', text: '✗ web#981 merged 16:40  → between 14:09 and 16:47 the UI reads a field that is gone' },
    ],
    carbon: [
      { kind: 'cmd', who: 'agent', text: 'carbon lane create feat/plan-to-tier' },
      { kind: 'cmd', who: 'agent', text: 'carbon patch -t repos/api --lane feat/plan-to-tier --intent "api: plan → tier" --replace src/billing.ts --old "plan:" --new "tier:"' },
      { kind: 'cmd', who: 'agent', text: 'carbon patch -t repos/web --lane feat/plan-to-tier --intent "web: read tier" --replace src/Account.tsx --old "user.plan" --new "user.tier"' },
      { kind: 'note', text: '# One lane spans both trees, so the change is reviewed and approved as one thing.' },
      { kind: 'cmd', who: 'agent', text: 'carbon lane land feat/plan-to-tier --intent "billing: rename plan to tier"' },
      { kind: 'ok', text: 'changeset_id: 2d9c41aa-…   entity_count: 2' },
      { kind: 'ok', text: 'substrate: repos/api (tree), repos/web (tree)' },
      { kind: 'cmd', who: 'agent', text: 'carbon cut tier-1 && carbon archive publish --cut tier-1 --wait repos/api repos/web' },
      { kind: 'ok', text: '✓ both rendered from one sealed cut, both deployed from it' },
    ],
    score: [
      { label: 'Units of review', git: '2 pull requests', carbon: '1 lane' },
      { label: 'What makes the two changes one', git: 'a note in a PR title', carbon: 'one changeset: both trees or neither' },
      { label: 'Window where they disagree', git: '2 h 38 min in this example', carbon: 'none: one cut holds both' },
    ],
    takeaway:
      'In git, a repository is the edge of atomicity. In Carbon a lane spans trees, so a change that crosses repositories lands, is cut and is deployed as one thing.',
  },
  {
    id: 'why',
    tab: 'What did the agent do, and why?',
    title: 'A week later: which agent changed this line, under what instruction, and can we trust the history?',
    setup: 'You need to audit a change an agent made last week, without trusting anyone’s laptop.',
    git: [
      { kind: 'cmd', who: 'you', text: 'git clone git@github.com:acme/app.git   # 2.31 GiB, to ask one question' },
      { kind: 'cmd', who: 'you', text: 'git blame -L 42,42 src/auth/session.ts' },
      { kind: 'out', text: '5be2d17 (agent-bot 2026-12-04) export const TIMEOUT_MIN = 20;' },
      { kind: 'cmd', who: 'you', text: 'git show 5be2d17 --stat' },
      { kind: 'out', text: '    fix stuff' },
      { kind: 'note', text: '# The message is whatever the agent wrote. A force-push could have rewritten all of it.' },
    ],
    carbon: [
      { kind: 'cmd', who: 'you', text: 'carbon call trees.blame \'{"tree":"repos/app","path":"src/auth/session.ts"}\'' },
      { kind: 'out', text: '# each line → its changeset, its actor, and the intent the change was landed with' },
      { kind: 'ok', text: 'line 42  changeset 91ad7b30  lane fix/session-ttl  "auth: shorten session TTL to 20m"' },
      { kind: 'note', text: '# No clone: blame, history, diff and grep are server calls.' },
      { kind: 'cmd', who: 'you', text: 'carbon seal verify . --commit commit.txt' },
      { kind: 'ok', text: 'ok   commit: Carbon-Manifest equals the manifest digest' },
      { kind: 'ok', text: 'ok   commit: its tree is the directory\'s git tree' },
      { kind: 'note', text: '# History is forward-only and hash-chained: a revert is a new landing, a cut never moves.' },
    ],
    score: [
      { label: 'Data needed to answer', git: 'a full clone', carbon: 'one call' },
      { label: 'Why the line changed', git: 'the commit message, if any', carbon: 'the landing’s intent, always' },
      { label: 'Can history be rewritten?', git: 'yes, by force-push', carbon: 'no: sealed, forward-only' },
    ],
    takeaway:
      'Agents make thousands of changes nobody watched. Carbon records who made each one and why, on the server, in a chain that cannot be rewritten, and every git commit it renders can be checked offline.',
  },
];

const STEP_MS = 420;

function Terminal({ title, lines, shown, accent }: { title: string; lines: Line[]; shown: number; accent: 'git' | 'carbon' }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [shown]);
  const done = shown >= lines.length;
  return (
    <div className={`flex min-w-0 flex-col rounded-xl border ${accent === 'carbon' ? 'border-emerald-500/40' : 'border-zinc-800'} bg-black/60`}>
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2">
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
          <span className={`ml-2 font-mono text-xs font-semibold ${accent === 'carbon' ? 'text-emerald-300' : 'text-zinc-300'}`}>{title}</span>
        </span>
        <span className="font-mono text-[11px] text-zinc-500">
          {done ? `done · ${lines.filter((l) => l.kind === 'cmd').length} commands` : `${Math.min(shown, lines.length)}/${lines.length}`}
        </span>
      </div>
      <div ref={ref} className="h-80 overflow-y-auto px-4 py-3 font-mono text-[12px] leading-relaxed" aria-live="polite">
        {lines.slice(0, shown).map((l, i) => (
          <div key={i} className="whitespace-pre-wrap break-words">
            {l.kind === 'cmd' ? (
              <>
                <span className="text-zinc-500">{l.who ? `${l.who} ` : ''}$ </span>
                <span className="text-zinc-100">{l.text}</span>
              </>
            ) : (
              <span
                className={
                  l.kind === 'err'
                    ? 'text-rose-400'
                    : l.kind === 'ok'
                      ? 'text-emerald-400'
                      : l.kind === 'note'
                        ? 'text-amber-300/90'
                        : 'text-zinc-400'
                }
              >
                {l.text}
              </span>
            )}
          </div>
        ))}
        {!done && <span className="inline-block h-3.5 w-2 animate-pulse bg-zinc-400 align-middle" />}
      </div>
    </div>
  );
}

export function AgentRaceDemo() {
  const [active, setActive] = useState(0);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const started = useRef(false);
  const section = useRef<HTMLElement>(null);
  const s = SCENARIOS[active];
  const total = Math.max(s.git.length, s.carbon.length);
  const finished = step >= total;

  const play = useCallback(() => {
    const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setStep(Number.MAX_SAFE_INTEGER);
      setPlaying(false);
      return;
    }
    setStep(0);
    setPlaying(true);
  }, []);

  useEffect(() => {
    if (!playing) return;
    if (step >= total) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setStep((n) => n + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [playing, step, total]);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!started.current && entries.some((e) => e.isIntersecting)) {
          started.current = true;
          play();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [play]);

  const choose = (i: number) => {
    setActive(i);
    started.current = true;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setStep(reduce ? Number.MAX_SAFE_INTEGER : 0);
    setPlaying(!reduce);
  };

  const gitDone = step >= s.git.length;
  const carbonDone = step >= s.carbon.length;

  return (
    <section ref={section} aria-label="Git and Carbon, side by side (replay)" className="space-y-5">
      <div className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">See it, side by side</p>
        <h2 className="text-3xl font-bold tracking-tight text-white">The same agents. The same task. Git, then Carbon.</h2>
      </div>

      <div role="tablist" aria-label="Scenarios" className="flex flex-wrap gap-2">
        {SCENARIOS.map((sc, i) => (
          <button
            key={sc.id}
            role="tab"
            aria-selected={i === active}
            type="button"
            onClick={() => choose(i)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              i === active
                ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/50'
                : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
            }`}
          >
            {sc.tab}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl space-y-1">
          <h3 className="text-lg font-semibold text-white">{s.title}</h3>
          <p className="text-sm text-zinc-400">{s.setup}</p>
        </div>
        <button
          type="button"
          onClick={play}
          className="rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 font-mono text-xs font-semibold text-white hover:border-emerald-400"
        >
          {playing ? 'Playing…' : finished ? '↻ Replay' : '▶ Play'}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Terminal title="git" lines={s.git} shown={step} accent="git" />
        <Terminal title="carbon" lines={s.carbon} shown={step} accent="carbon" />
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-900/80 font-mono text-xs text-zinc-400">
            <tr>
              <th className="px-4 py-2.5 font-medium" />
              <th className="px-4 py-2.5 font-medium">git</th>
              <th className="px-4 py-2.5 font-medium text-emerald-300">carbon</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/80">
            {s.score.map((row) => (
              <tr key={row.label}>
                <td className="px-4 py-3 text-zinc-300">{row.label}</td>
                <td className={`px-4 py-3 font-mono text-xs transition-opacity duration-500 ${gitDone ? 'text-rose-300 opacity-100' : 'opacity-0'}`}>{row.git}</td>
                <td className={`px-4 py-3 font-mono text-xs transition-opacity duration-500 ${carbonDone ? 'text-emerald-300 opacity-100' : 'opacity-0'}`}>{row.carbon}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className={`max-w-4xl text-base leading-relaxed text-zinc-200 transition-opacity duration-700 ${finished ? 'opacity-100' : 'opacity-40'}`}>
        {s.takeaway}
      </p>
      <p className="text-xs text-zinc-500">
        A replay, not a recording: the commands are real git and carbon syntax, and output is trimmed. Lines starting with # are notes.
        Ids, sizes and times are examples.
      </p>
    </section>
  );
}
