import Link from 'next/link';
import { AgentRaceDemo } from '@/components/AgentRaceDemo';
import { GitToCarbon } from '@/components/GitToCarbon';
import { PhenotypeProof } from '@/components/PhenotypeProof';
import { SiteHeader, SiteFooter } from '@/components/SiteChrome';
import { CORE_PRIMITIVES, RECORD_LINKS } from '@/lib/carbon-scm';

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
    scope: 'The relational server engine: lane composer, cut engine & Git archive renderer. Not yet published.',
    note: 'Its licence when published: AGPLv3, with commercial licences for proprietary embedding. Carbon Forge runs it today.',
  },
];

const PRIMITIVES = CORE_PRIMITIVES.map((primitive) => ({
  href: `/docs/primitives/${primitive.slug}`,
  title: primitive.title,
  body: primitive.description,
}));

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl space-y-20 px-6 py-12">
      <SiteHeader />

      <section className="space-y-6">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
          An open standard for source control built for agents
        </p>
        <h1 className="max-w-4xl text-4xl font-bold tracking-tight text-white sm:text-6xl">
          Git was built for people. Carbon is built for agents.
        </h1>
        <p className="max-w-3xl text-lg leading-relaxed text-zinc-300">
          No clones, no branches that rot, no races for main. Agents change one record on the server, over MCP. Every
          landing carries its intent, conflicts come back named instead of as markers in a file, and every cut renders
          an ordinary git commit that anyone can verify offline.
        </p>
        <p className="font-mono text-sm text-zinc-400">
          The commit is a call. The record is the store. Git is a phenotype.
        </p>
        <div className="flex flex-wrap items-center gap-4 pt-2">
          <a
            href="#side-by-side"
            className="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
          >
            See it side by side ↓
          </a>
          <Link
            href="/quickstart"
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:border-zinc-500"
          >
            Quickstart with the CLI
          </Link>
          <Link href="/spec" className="text-sm font-medium text-emerald-400 hover:text-emerald-300">
            Read the specification →
          </Link>
        </div>
        <p className="text-sm text-zinc-400">
          We build Carbon with Carbon. This site, the CLI and the specification live in a{' '}
          <a href={RECORD_LINKS.home} target="_blank" rel="noreferrer" className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300">
            public Carbon workspace
          </a>
          : read the{' '}
          <a href={RECORD_LINKS.cliTree} target="_blank" rel="noreferrer" className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300">
            CLI&apos;s code tree
          </a>
          , this{' '}
          <a href={RECORD_LINKS.siteTree} target="_blank" rel="noreferrer" className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300">
            site&apos;s
          </a>
          , and the{' '}
          <a href={RECORD_LINKS.adrs} target="_blank" rel="noreferrer" className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300">
            decisions behind them
          </a>
          .
        </p>
      </section>

      <div id="side-by-side" className="scroll-mt-8">
        <AgentRaceDemo />
      </div>

      <GitToCarbon />

      <PhenotypeProof />

      <section aria-label="Carbon and Anthropic's Scion" className="grid gap-6 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 md:grid-cols-[1.2fr_1fr]">
        <div className="space-y-4">
          <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">Why now</p>
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Anthropic rebuilt source control in-house. Carbon makes that kind of design an open standard.
          </h2>
          <p className="leading-relaxed text-zinc-300">
            In October 2026 Anthropic described replacing git for its monorepo with Scion, after merges grew from about
            2,500 a day to over 30,000. Its root cause: git assumes &ldquo;every clone is a complete, self-contained
            repository.&rdquo; Anthropic says Scion is not offered for general use and shared its thinking instead. Carbon
            SCM is a specification anyone can implement, with an open-source CLI.
          </p>
          <div className="flex flex-wrap gap-4 text-sm">
            <Link href="/docs/scion" className="font-medium text-emerald-400 hover:text-emerald-300">
              Carbon and Scion, principle by principle →
            </Link>
            <a
              href="https://www.anthropic.com/research/redesigning-source-control"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-zinc-300 hover:text-white"
            >
              Read Anthropic&apos;s announcement ↗
            </a>
          </div>
          <p className="text-xs text-zinc-400">Not affiliated with Anthropic. The figures are Anthropic&apos;s, about Anthropic.</p>
        </div>
        <ul className="space-y-3 self-center">
          {[
            ['“Clients are always online.”', 'Every carbon command is a call to the server. There is nothing to clone.'],
            ['“Commits must be cheap, incremental, and lock-free.”', 'A changeset writes only what it names, with no merge queue.'],
            ['“The working copy is optional, and sparse by design.”', 'carbon materialize writes only the files a build asks for.'],
          ].map(([q, a]) => (
            <li key={q} className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
              <p className="text-sm font-semibold text-white">{q}</p>
              <p className="mt-1 text-sm text-zinc-400">{a}</p>
            </li>
          ))}
        </ul>
      </section>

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

      <SiteFooter />
    </main>
  );
}
