import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/metadata';
import Link from 'next/link';
import { SiteHeader, SiteFooter } from '@/components/SiteChrome';
import { ECOSYSTEM_LINKS } from '@/lib/carbon-scm';

export const metadata: Metadata = pageMetadata({
  title: 'Quickstart — the carbon CLI',
  description:
    'Install the carbon CLI, connect it to a Carbon SCM server, and take one change from a lane to a sealed cut and a rendered Git commit.',
  path: '/quickstart',
});

const STEPS = [
  {
    title: 'Install carbon',
    note: 'With Rust 1.89 or later. The crate is carbon-scm-cli; the command is carbon.',
    code: `cargo install --locked carbon-scm-cli
carbon --version`,
  },
  {
    title: 'Sign in',
    note: 'Sign in through your browser: no token to create or copy. The sign-in goes to the OS keychain and renews itself. Tick Apex on the consent page to reach every instance you belong to. Several agents on one machine? Give each its own profile, with its own workspace and sign-in: carbon config profiles create <name>, then carbon --profile <name> auth login.',
    code: `carbon auth login
carbon config set workspace <workspace-uuid>
carbon version --server`,
  },
  {
    title: 'Change the record on a lane, and land it',
    note: 'No clone, no working copy: an explicit operation with an intent, stored on a lane.',
    code: `carbon lane create fix/readme
carbon patch -t repos/app --lane fix/readme --intent "docs: fix a typo" \\
  --replace README.md --old "teh record" --new "the record"
carbon lane diff fix/readme
carbon lane land fix/readme --intent "docs: fix a typo"`,
  },
  {
    title: 'Cut, render and push',
    note: 'A sealed cut renders as a Git commit with Carbon-* trailers; --wait follows the CI runs it starts.',
    code: `carbon cut readme-fix
carbon archive publish --cut readme-fix --wait repos/app`,
  },
];

export default function QuickstartPage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-12 space-y-10 text-zinc-100">
      <SiteHeader />

      <section className="space-y-3">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">Quickstart</p>
        <h1 className="text-4xl font-bold tracking-tight text-white">From a lane to a Git commit in four steps</h1>
        <p className="max-w-3xl text-base leading-relaxed text-zinc-300">
          The <code className="font-mono text-emerald-200">carbon</code> CLI is the open-source (Apache 2.0) client for any Carbon SCM
          server. Today that server is Carbon Forge: no self-hostable Carbon SCM server has been published yet.
        </p>
      </section>

      <ol className="space-y-6">
        {STEPS.map((step, i) => (
          <li key={step.title} className="space-y-3">
            <h2 className="text-lg font-semibold text-white">
              <span className="mr-2 font-mono text-emerald-400">{i + 1}.</span>
              {step.title}
            </h2>
            <p className="text-sm text-zinc-300">{step.note}</p>
            <pre className="overflow-x-auto rounded-xl border border-zinc-800 bg-black/80 p-5 font-mono text-xs leading-relaxed text-emerald-200">
              <code>{step.code}</code>
            </pre>
          </li>
        ))}
      </ol>

      <section className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-white">Go further</h2>
          <p className="text-sm text-zinc-300">
            The full walkthrough, the CLI guide, and every MCP tool your agents can call.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/docs/quickstart" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400">
            Full quickstart
          </Link>
          <Link href="/docs/cli" className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-white hover:border-emerald-400">
            CLI guide
          </Link>
          <Link href="/docs/api" className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-white hover:border-emerald-400">
            MCP API reference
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
