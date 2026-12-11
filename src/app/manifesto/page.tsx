import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/metadata';
import Link from 'next/link';
import { SiteHeader, SiteFooter } from '@/components/SiteChrome';
import { ECOSYSTEM_LINKS } from '@/lib/carbon-scm';

export const metadata: Metadata = pageMetadata({
  title: 'The Post-Clone Manifesto',
  description:
    'Why local clones, human branches, and merge queues fail under concurrent AI agents.',
  path: '/manifesto',
});

export default function ManifestoPage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-12 space-y-12 text-zinc-100">
      <SiteHeader />

      <section className="space-y-4">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
          Manifesto
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-white">
          The commit is a call. The record is the store. Git is a phenotype.
        </h1>
        <p className="max-w-3xl text-lg leading-relaxed text-zinc-300">
          Git was built for human branches, local clones, and file-level diffs. Carbon SCM is the relational successor built for concurrent AI agents—replacing cloned repositories and merge queues with a single relational record of code, knowledge, and cryptographic intent.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-2">
          <h2 className="text-base font-semibold text-white">1. Zero-Clone Relational Record</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            Agents read slices and apply surgical patches directly via MCP/API calls instead of cloning full repositories per task or sandbox.
          </p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-2">
          <h2 className="text-base font-semibold text-white">2. Live Lane Overlays</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            Concurrent agents write isolated patches on lanes composed fresh over trunk on every read, avoiding branch drift and serial merge queues.
          </p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-2">
          <h2 className="text-base font-semibold text-white">3. Sealed Workspace Cuts</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            Cuts seal trunk revisions and open lane sequences into chained snapshot manifests for deterministic builds, audits, and rollbacks.
          </p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-2">
          <h2 className="text-base font-semibold text-white">4. Git as a Derived Phenotype</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            Deterministic Git commits carry Carbon-Seal and Carbon-Manifest trailers so GitHub/GitLab remotes and CI pipelines keep working without rip-and-replace.
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-white">Explore Primitives &amp; Managed Cloud</h2>
          <p className="text-sm text-zinc-300">
            Dive into the four core primitives or run managed multi-tenant workspaces on Carbon Forge.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/primitives" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400">
            Core Primitives
          </Link>
          <a href={ECOSYSTEM_LINKS.carbonForgeCloud} target="_blank" rel="noreferrer" className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-white hover:border-emerald-400">
            Carbon Forge →
          </a>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
