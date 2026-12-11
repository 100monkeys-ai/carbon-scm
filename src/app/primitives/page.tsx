import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/metadata';
import Link from 'next/link';
import { SiteHeader, SiteFooter } from '@/components/SiteChrome';
import { LiveSubstrateProof } from '@/components/LiveSubstrateProof';
import { LaneConflictInspector } from '@/components/LaneConflictInspector';
import { GitPhenotypeVerifier } from '@/components/GitPhenotypeVerifier';
import { CORE_PRIMITIVES } from '@/lib/carbon-scm';

export const metadata: Metadata = pageMetadata({
  title: 'Core Primitives — The Record, Lanes, Cuts & Git Phenotype',
  description:
    'Relational record, live patch lanes, sealed workspace cuts, and deterministic Git archive rendering.',
  path: '/primitives',
});

export default function PrimitivesPage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12 space-y-12 text-zinc-100">
      <SiteHeader />

      <section className="space-y-4">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
          Architecture Primitives
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-white">
          Four Primitives Replacing Clone-and-Branch Workflows
        </h1>
        <p className="max-w-3xl text-lg leading-relaxed text-zinc-300">
          Every mutation in Carbon SCM is an atomic changeset against a unified relational record, composed dynamically across lanes, sealed at cuts, and rendered deterministically as a Git phenotype.
        </p>
      </section>

      <LiveSubstrateProof />

      <LaneConflictInspector />

      <GitPhenotypeVerifier />

      <section className="grid gap-5 md:grid-cols-2">
        {CORE_PRIMITIVES.map((primitive) => (
          <article key={primitive.slug} className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-3">
            <div className="font-mono text-xs text-emerald-400">Replaces: {primitive.replaces}</div>
            <h2 className="text-xl font-semibold text-white">{primitive.title}</h2>
            <p className="text-xs font-mono text-zinc-400">{primitive.subtitle}</p>
            <p className="text-sm leading-relaxed text-zinc-300">{primitive.description}</p>
            <div className="pt-2 flex flex-wrap gap-2">
              {primitive.keyMcpTools.map((tool) => (
                <span key={tool} className="rounded border border-zinc-700 bg-zinc-950 px-2.5 py-0.5 font-mono text-xs text-emerald-200">
                  {tool}
                </span>
              ))}
            </div>
            <div className="pt-2">
              <Link href={`/docs/primitives/${primitive.slug}`} className="text-xs font-semibold text-emerald-400 hover:text-emerald-300">
                Read {primitive.title} guide →
              </Link>
            </div>
          </article>
        ))}
      </section>

      <SiteFooter />
    </main>
  );
}
