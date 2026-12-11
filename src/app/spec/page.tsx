import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader, SiteFooter } from '@/components/SiteChrome';
import { ECOSYSTEM_LINKS } from '@/lib/carbon-scm';

export const metadata: Metadata = {
  title: 'Normative Specification Hub (RFC 2119)',
  description:
    'Canonical Carbon SCM and SEAL provenance specification synchronized from the carbon-scm workspace.',
};

const SPEC_CHAPTERS = [
  { slug: 'data-model', title: 'Data Model & Relational Entities', summary: 'Trees, blobs, pages, atoms, changesets, and revision chains.' },
  { slug: 'content-addressing-and-seal', title: 'Content Addressing & SEAL', summary: 'Canonical JSON CJ(v), SHA-256 digests, and nn-seal/1 & nn-seal/2 seals.' },
  { slug: 'lanes', title: 'Lanes & Live Composition', summary: 'Patch overlays, read-time composition, conflict reporting, and landing rules.' },
  { slug: 'cuts-and-snapshots', title: 'Cuts & Snapshots', summary: 'Sealed nn-snap/2 manifests, cut names, notes, and forward-only reverts.' },
  { slug: 'git-archive', title: 'Git Archive Phenotype', summary: 'Deterministic Git object rendering, trailers, tags, and remote push.' },
  { slug: 'identity-tokens-and-reach', title: 'Identity, Scoped Tokens & Reach', summary: 'Execution token scoping, workspace reach, and verification boundaries.' },
];

export default function SpecHubPage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12 space-y-12 text-zinc-100">
      <SiteHeader />

      <section className="space-y-4">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
          Normative Specification Hub
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-white">
          Carbon SCM &amp; SEAL Specification
        </h1>
        <p className="max-w-3xl text-lg leading-relaxed text-zinc-300">
          Authored in the <code className="text-emerald-300">carbon-scm</code> workspace (<code className="text-emerald-300">9cdb44d4-8f08-4972-9482-2f1b895ee432</code>) on instance <code className="text-emerald-300">100monkeys-ai</code> under <code className="text-emerald-300">spec/</code> and synchronized via <code className="text-emerald-300">npm run sync-spec</code>.
        </p>
        <p className="max-w-3xl text-sm leading-relaxed text-zinc-400">
          An open specification: the text is licensed under CC BY 4.0, its code samples and test vectors under Apache 2.0, with a royalty-free patent licence to implement it (defensive termination). No trademark rights are granted beyond truthfully describing an implementation.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link href="/spec/seal-verification" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400">
            SEAL Verification Format (Apache 2.0)
          </Link>
          <a href={ECOSYSTEM_LINKS.specWorkspaceIndex} target="_blank" rel="noreferrer" className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-white hover:border-emerald-400">
            Workspace Spec Index →
          </a>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {SPEC_CHAPTERS.map((chapter) => (
          <div key={chapter.slug} className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-2">
            <h2 className="text-lg font-semibold text-white">{chapter.title}</h2>
            <p className="text-sm leading-relaxed text-zinc-300">{chapter.summary}</p>
            <p className="font-mono text-xs text-zinc-400">
              Source path: <code className="text-emerald-300">spec/{chapter.slug}</code>
            </p>
          </div>
        ))}
      </section>

      <SiteFooter />
    </main>
  );
}
