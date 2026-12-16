import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/metadata';
import Link from 'next/link';
import { SiteHeader, SiteFooter } from '@/components/SiteChrome';
import { GitPhenotypeVerifier } from '@/components/GitPhenotypeVerifier';
import { ECOSYSTEM_LINKS } from '@/lib/carbon-scm';

export const metadata: Metadata = pageMetadata({
  title: 'Protocol, CLI & MCP Reference',
  description:
    'Model Context Protocol (MCP) tool groups, scoped execution tokens, and integration with AEGIS and Zaru.',
  path: '/protocol',
});

const TOOL_GROUPS = [
  {
    group: 'Record, Trees, Pages & Atoms',
    tools: ['trees.get', 'trees.apply_patch', 'pages.apply_patch', 'atoms.apply_patch', 'changesets.apply'],
    notes: 'Read slices, apply direct text patches or content_text upserts, and commit multi-entity changesets atomically.',
  },
  {
    group: 'Lanes, Conflicts & Landing',
    tools: ['lanes.create', 'lanes.diff', 'lanes.conflicts', 'lanes.resolve', 'lanes.approve', 'lanes.land'],
    notes: 'Compose patch overlays over trunk on read, detect collisions deterministically, and enforce approval gates.',
  },
  {
    group: 'Clearances & Forks',
    tools: ['clearances.request', 'clearances.review', 'clearances.comment', 'clearances.apply_suggestion', 'trees.fork', 'trees.sync_from_upstream'],
    notes: 'Request review of a lane from named reviewers, comment on lines and apply suggestions, clear it to land; fork a tree, sync upstream cuts, and offer a fork lane upstream.',
  },
  {
    group: 'Snapshots, Cuts & Notes',
    tools: ['snapshots.prepare', 'snapshots.approve', 'snapshots.cut', 'snapshots.materialize', 'snapshots.revert', 'cuts.notes'],
    notes: 'Prepare and approve a candidate under .cut-rules, seal workspace-wide nn-snap/2 snapshots, inspect revisions at a cut, and revert forward-only.',
  },
  {
    group: 'Git Archive Phenotype',
    tools: ['archives.render', 'archives.verify', 'archives.set_remote', 'archives.push'],
    notes: 'Render deterministic Git commits and nn/<cut> tags with Carbon-Seal and Carbon-Manifest trailers.',
  },
];

export default function ProtocolPage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12 space-y-12 text-zinc-100">
      <SiteHeader />

      <section className="space-y-4">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
          Protocol &amp; MCP Reference
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-white">
          Structured Relational Calls Instead of Local Clones
        </h1>
        <p className="max-w-3xl text-lg leading-relaxed text-zinc-300">
          Client SDKs, CLI tools, and MCP adapters are licensed under <strong className="text-white">Apache 2.0</strong> so commercial and open-source agent harnesses—including AEGIS and Zaru—can read and patch Carbon SCM with zero copyleft risk.
        </p>
      </section>

      <GitPhenotypeVerifier />

      <section className="grid gap-4 md:grid-cols-2">
        {TOOL_GROUPS.map((item) => (
          <div key={item.group} className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-3">
            <h2 className="text-lg font-semibold text-white">{item.group}</h2>
            <p className="text-sm leading-relaxed text-zinc-300">{item.notes}</p>
            <div className="flex flex-wrap gap-2">
              {item.tools.map((tool) => (
                <span key={tool} className="rounded border border-zinc-700 bg-zinc-950 px-2.5 py-0.5 font-mono text-xs text-emerald-200">
                  {tool}
                </span>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-white">Every tool, every argument</h2>
          <p className="text-sm text-zinc-300">
            The MCP API reference is generated from the canonical catalog; the catalog itself is one JSON document. The carbon CLI speaks the same tools.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/docs/api" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400">
            MCP API reference
          </Link>
          <a href="/api/carbon-mcp-api.json" className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-white hover:border-emerald-400">
            Catalog JSON
          </a>
          <Link href="/docs/cli" className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-white hover:border-emerald-400">
            carbon CLI
          </Link>
          <a href={ECOSYSTEM_LINKS.aegisDocs} target="_blank" rel="noreferrer" className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-white hover:border-emerald-400">
            AEGIS Docs →
          </a>
          <a href={ECOSYSTEM_LINKS.zaruSite} target="_blank" rel="noreferrer" className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-white hover:border-emerald-400">
            Zaru →
          </a>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
