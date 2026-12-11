import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/metadata';
import Link from 'next/link';
import defaultMdxComponents from 'fumadocs-ui/mdx';
import { DocsBody } from 'fumadocs-ui/page';
import { SiteHeader, SiteFooter } from '@/components/SiteChrome';
import { ECOSYSTEM_LINKS } from '@/lib/carbon-scm';
import { specSource } from '@/lib/source';

export const metadata: Metadata = pageMetadata({
  title: 'Normative Specification Hub (RFC 2119)',
  description:
    'Canonical Carbon SCM and SEAL provenance specification, projected at build time from the carbon-scm workspace.',
  path: '/spec',
});

export default function SpecHubPage() {
  // content/spec/index.md is the workspace's `spec` page, written by scripts/sync-spec.mjs.
  const index = specSource.getPage([]);
  if (!index) {
    throw new Error('content/spec/index.md is missing: run `npm run sync-spec` (it needs CARBON_TOKEN) before building.');
  }
  const MDX = index.data.body;

  return (
    <main className="mx-auto max-w-6xl px-6 py-12 space-y-12 text-zinc-100">
      <SiteHeader />

      <section className="space-y-4">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
          Normative Specification Hub
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-white">{index.data.title}</h1>
        <p className="max-w-3xl text-lg leading-relaxed text-zinc-300">
          Authored in the <code className="text-emerald-300">carbon-scm</code> workspace (<code className="text-emerald-300">9cdb44d4-8f08-4972-9482-2f1b895ee432</code>) on instance <code className="text-emerald-300">100monkeys-ai</code> under <code className="text-emerald-300">spec/</code>, and projected into this site at build time by <code className="text-emerald-300">npm run sync-spec</code>.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link href="/spec/introduction" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400">
            Read the specification
          </Link>
          <Link href="/spec/seal-verification" className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-white hover:border-emerald-400">
            SEAL Verification Format (Apache 2.0)
          </Link>
          <a href={ECOSYSTEM_LINKS.specWorkspaceIndex} target="_blank" rel="noreferrer" className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-white hover:border-emerald-400">
            Workspace Spec Index →
          </a>
        </div>
      </section>

      <DocsBody>
        <MDX components={defaultMdxComponents} />
      </DocsBody>

      <SiteFooter />
    </main>
  );
}
