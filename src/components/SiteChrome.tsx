import Link from 'next/link';
import { TOP_NAV_LINKS } from '@/lib/navigation';
import { ECOSYSTEM_LINKS, RECORD_LINKS } from '@/lib/carbon-scm';

export function SiteHeader() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800/80 pb-5">
      <div className="flex items-center gap-3">
        <Link href="/" aria-label="Carbon SCM home" className="flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/carbon-logo-dark.svg" alt="Carbon SCM" width={112} height={29} className="h-7 w-auto" />
        </Link>
        <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-xs text-emerald-300 ring-1 ring-emerald-500/30">
          Open standard · Spec v1.0
        </span>
      </div>
      <nav className="flex flex-wrap items-center gap-5 text-sm text-zinc-300">
        {TOP_NAV_LINKS.map((item) =>
          item.external ? (
            <a
              key={item.href}
              href={item.href}
              target="_blank"
              rel="noreferrer"
              className="rounded-md border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-emerald-400 hover:text-white"
            >
              {item.label} →
            </a>
          ) : (
            <Link key={item.href} href={item.href} className="hover:text-white">
              {item.label}
            </Link>
          ),
        )}
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-800/80 pt-6 text-xs text-zinc-400">
      <span>
        Open source forever. Built in the open, on Carbon:{' '}
        <a href={RECORD_LINKS.home} target="_blank" rel="noreferrer" className="text-zinc-300 underline underline-offset-2 hover:text-white">
          browse the record ↗
        </a>
      </span>
      <div className="flex flex-wrap items-center gap-4">
        <Link href="/docs" className="hover:text-zinc-200">Docs</Link>
        <Link href="/manifesto" className="hover:text-zinc-200">Manifesto</Link>
        <Link href="/primitives" className="hover:text-zinc-200">Primitives</Link>
        <Link href="/spec" className="hover:text-zinc-200">Specification</Link>
        <Link href="/docs/cli" className="hover:text-zinc-200">CLI</Link>
        <Link href="/docs/api" className="hover:text-zinc-200">MCP API</Link>
        <Link href="/docs/scion" className="hover:text-zinc-200">Carbon and Scion</Link>
        <Link href="/brand" className="hover:text-zinc-200">Brand</Link>
        <Link href="/licensing" className="hover:text-zinc-200">Licensing</Link>
        <Link href="/quickstart" className="hover:text-zinc-200">Quickstart</Link>
        <a href={ECOSYSTEM_LINKS.carbonForgeCloud} target="_blank" rel="noreferrer" className="hover:text-zinc-200">
          Carbon Forge Cloud
        </a>
      </div>
    </footer>
  );
}
