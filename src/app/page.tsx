import Link from 'next/link';
import { LiveSubstrateProof } from '@/components/LiveSubstrateProof';
import { GitVsCarbonComparison } from '@/components/GitVsCarbonComparison';
import { CORE_PRIMITIVES, ECOSYSTEM_LINKS } from '@/lib/carbon-scm';

const LICENSES = [
  {
    layer: 'SEAL Provenance & Verification',
    license: 'Apache 2.0',
    scope: 'Carbon-Seal, Carbon-Manifest, .carbon/perspective.json, verification libraries & test vectors',
    note: 'Permissive with patent protection so any CI/CD runner or security tool can verify seals with zero legal friction.',
  },
  {
    layer: 'Client SDKs, CLI & MCP Adapters',
    license: 'Apache 2.0',
    scope: 'Rust, TypeScript & Python SDKs, CLI tools, MCP server & agent harness adapters',
    note: 'Zero copyleft obligations for commercial or proprietary AI agent stacks.',
  },
  {
    layer: 'Carbon SCM Core Engine',
    license: 'AGPLv3 + Commercial Dual-License',
    scope: 'Self-hostable relational server engine, WAL engine, lane composer, cut engine & Git archive renderer',
    note: 'Open source forever under AGPLv3 against closed-source SaaS clones; commercial licenses available for proprietary embedding.',
  },
];

const PRIMITIVES = CORE_PRIMITIVES.map((primitive) => ({
  href: `/docs/primitives/${primitive.slug}`,
  title: primitive.title,
  body: primitive.description,
}));

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12 space-y-16">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div className="flex items-center gap-3">
          <span className="font-mono text-base font-bold tracking-tight text-white">
            carbon-scm.com
          </span>
          <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-xs text-emerald-300 ring-1 ring-emerald-500/30">
            Fumadocs · Spec v1.0
          </span>
        </div>
        <nav className="flex flex-wrap items-center gap-5 text-sm text-zinc-300">
          <Link href="/manifesto" className="hover:text-white">Manifesto</Link>
          <Link href="/primitives" className="hover:text-white">Primitives</Link>
          <Link href="/spec" className="hover:text-white">Specification</Link>
          <Link href="/protocol" className="hover:text-white">Protocol &amp; MCP</Link>
          <Link href="/ecosystem" className="hover:text-white">Ecosystem</Link>
          <Link href="/licensing" className="hover:text-white">Licensing</Link>
          <a
            href="https://carbonforge.dev"
            target="_blank"
            rel="noreferrer"
            className="rounded-md border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-emerald-400 hover:text-white"
          >
            Cloud: Carbon Forge →
          </a>
        </nav>
      </header>

      <section className="space-y-6">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
          Relational Source Control for Concurrent AI Agents
        </p>
        <h1 className="max-w-4xl text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Git was built for human branches. Carbon SCM is built for concurrent agents.
        </h1>
        <p className="max-w-3xl text-lg leading-relaxed text-zinc-300">
          Replace local clones, stale branches, and merge queues with a single relational record of code, knowledge, and cryptographic intent—while rendering byte-for-byte compatible Git commits as a derived phenotype.
        </p>
        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Link
            href="/spec"
            className="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
          >
            Read the Specification
          </Link>
          <Link
            href="/quickstart"
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:border-zinc-500"
          >
            Self-Host Core (AGPLv3)
          </Link>
          <a
            href={ECOSYSTEM_LINKS.carbonForgeCloud}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-medium text-emerald-400 hover:text-emerald-300"
          >
            Managed enterprise cloud on Carbon Forge →
          </a>
        </div>
      </section>

      <LiveSubstrateProof />

      <GitVsCarbonComparison />

      <section className="grid gap-5 md:grid-cols-2">
        {PRIMITIVES.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 transition hover:border-emerald-500/50 hover:bg-zinc-900"
          >
            <h2 className="text-lg font-semibold text-white group-hover:text-emerald-300">
              {item.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">{item.body}</p>
          </Link>
        ))}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-2xl font-bold text-white">Split-Licensing Architecture</h2>
          <p className="font-mono text-xs text-zinc-400">
            Open source forever. Built to outlive any vendor—including us.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {LICENSES.map((tier) => (
            <div
              key={tier.layer}
              className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-5 space-y-2"
            >
              <p className="font-mono text-xs text-emerald-400">{tier.license}</p>
              <h3 className="text-base font-semibold text-white">{tier.layer}</h3>
              <p className="text-xs font-medium text-zinc-400">{tier.scope}</p>
              <p className="text-sm leading-relaxed text-zinc-300">{tier.note}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-800/80 pt-6 text-xs text-zinc-400">
        <span>Open source forever. Built to outlive any vendor—including us.</span>
        <div className="flex items-center gap-4">
          <Link href="/licensing" className="hover:text-zinc-200">Licensing &amp; FAQ</Link>
          <a href={ECOSYSTEM_LINKS.carbonForgeCloud} target="_blank" rel="noreferrer" className="hover:text-zinc-200">
            Carbon Forge Cloud
          </a>
        </div>
      </footer>
    </main>
  );
}
