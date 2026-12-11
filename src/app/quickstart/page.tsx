import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader, SiteFooter } from '@/components/SiteChrome';
import { ECOSYSTEM_LINKS } from '@/lib/carbon-scm';

export const metadata: Metadata = {
  title: 'Quickstart — Self-Host Core & Connect MCP',
  description:
    'Run the Fumadocs portal locally, sync normative spec chapters, and connect MCP agents to Carbon SCM.',
};

export default function QuickstartPage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-12 space-y-10 text-zinc-100">
      <SiteHeader />

      <section className="space-y-3">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
          Quickstart
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-white">
          Get Started with Carbon SCM
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-zinc-300">
          Run the portal locally, project normative specification chapters, or connect MCP agents directly to a Carbon SCM / Carbon Forge workspace.
        </p>
      </section>

      <pre className="overflow-x-auto rounded-xl border border-zinc-800 bg-black/80 p-5 font-mono text-xs leading-relaxed text-emerald-200">
        <code>{`npm install
npm run sync-spec
npm run dev`}</code>
      </pre>

      <section className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-white">Need Managed Multi-Tenant Cloud?</h2>
          <p className="text-sm text-zinc-300">
            Carbon Forge provides hosted workspaces, live derived documentation sites, and automated spec-to-AST drift checks.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/docs/quickstart" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400">
            Full Quickstart Guide
          </Link>
          <a href={ECOSYSTEM_LINKS.carbonForgeCloud} target="_blank" rel="noreferrer" className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-white hover:border-emerald-400">
            Carbon Forge Cloud →
          </a>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
