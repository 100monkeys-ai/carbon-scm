import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/metadata';
import { SiteHeader, SiteFooter } from '@/components/SiteChrome';
import { CutSnapshotTimeline } from '@/components/CutSnapshotTimeline';
import { ECOSYSTEM_LINKS } from '@/lib/carbon-scm';

export const metadata: Metadata = pageMetadata({
  title: 'Ecosystem — Carbon SCM, Carbon Forge, AEGIS & Zaru',
  description:
    'How open-source Carbon SCM connects with Carbon Forge cloud workspaces, AEGIS orchestration, and Zaru MCP routing.',
  path: '/ecosystem',
});

const ECOSYSTEM_CARDS = [
  {
    name: 'Carbon SCM (carbon-scm.com)',
    license: 'Apache 2.0 (SEAL & SDKs/MCP) · AGPLv3 + Dual-License (Core Engine)',
    url: ECOSYSTEM_LINKS.carbonScmSite,
    summary:
      'The open specification, the Apache-2.0 carbon CLI and SEAL verification, and the deterministic Git archive format.',
  },
  {
    name: 'Carbon Forge (carbonforge.dev)',
    license: 'Managed Cloud Platform',
    url: ECOSYSTEM_LINKS.carbonForgeCloud,
    summary:
      'Multi-tenant semantic knowledge and code workspaces, live derived static documentation sites, and automated spec-to-AST drift checks.',
  },
  {
    name: 'AEGIS Orchestrator',
    license: 'Open-Source / Apache 2.0 Runtime',
    url: ECOSYSTEM_LINKS.aegisDocs,
    summary:
      'Deterministic multi-agent orchestration and execution isolation layer that mints scoped tokens and runs governed agent tasks against lanes.',
  },
  {
    name: 'Zaru (myzaru.com)',
    license: 'Unified MCP Proxy & Governance',
    url: ECOSYSTEM_LINKS.zaruSite,
    summary:
      'Centralizes MCP tool access, per-connection scoping, approval gates for irreversible actions, and call/response audit logging.',
  },
];

export default function EcosystemPage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12 space-y-12 text-zinc-100">
      <SiteHeader />

      <section className="space-y-4">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
          Ecosystem Architecture
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-white">
          Open Core Substrate + Agent Orchestration &amp; Cloud
        </h1>
        <p className="max-w-3xl text-lg leading-relaxed text-zinc-300">
          Carbon SCM is an open specification. Carbon Forge implements it today, the carbon CLI speaks to any conforming server, and AEGIS and Zaru build on it.
        </p>
      </section>

      <CutSnapshotTimeline />

      <section className="grid gap-4 md:grid-cols-2">
        {ECOSYSTEM_CARDS.map((card) => (
          <div key={card.name} className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-2">
            <div className="font-mono text-xs text-emerald-400">{card.license}</div>
            <h2 className="text-lg font-semibold text-white">{card.name}</h2>
            <p className="text-sm leading-relaxed text-zinc-300">{card.summary}</p>
            <div className="pt-2">
              <a
                href={card.url}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
              >
                Visit {card.name} →
              </a>
            </div>
          </div>
        ))}
      </section>

      <SiteFooter />
    </main>
  );
}
