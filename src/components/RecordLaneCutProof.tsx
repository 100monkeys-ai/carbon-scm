const STEPS = [
  { label: 'Record', call: 'trees.apply_patch(lane: "agent-auth")', result: 'patch #1 stored on lane, trunk untouched' },
  { label: 'Lane', call: 'trees.get(lane: "agent-auth")', result: 'trunk@412 + lane patches, composed now' },
  { label: 'Land', call: 'lanes.land("agent-auth")', result: 'changeset 889 → trunk@413, sealed' },
  { label: 'Cut', call: 'snapshots.cut("v0.4.0")', result: 'nn-snap/2 seal over every tree, page and lane' },
  { label: 'Phenotype', call: 'archives.push', result: 'main fast-forwarded, tag nn/v0.4.0 pushed' },
];

export function RecordLaneCutProof() {
  return (
    <section aria-label="From call to phenotype" className="not-prose rounded-xl border border-zinc-800 bg-zinc-950/90 p-6 space-y-3">
      <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">The commit is a call</p>
      <ol className="space-y-2">
        {STEPS.map((step, i) => (
          <li key={step.label} className="grid gap-1 sm:grid-cols-[7rem_1fr] text-sm">
            <span className="font-semibold text-white">{i + 1}. {step.label}</span>
            <span className="font-mono text-xs text-zinc-300">
              {step.call} <span className="text-zinc-400">→</span> <span className="text-emerald-300">{step.result}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
