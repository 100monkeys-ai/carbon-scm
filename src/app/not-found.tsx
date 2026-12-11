import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader, SiteFooter } from '@/components/SiteChrome';

export const metadata: Metadata = {
  title: 'Not found',
  robots: { index: false },
};

const PLACES = [
  { href: '/', label: 'Home', note: 'What Carbon SCM is, and why it exists.' },
  { href: '/spec', label: 'Specification', note: 'The open Carbon SCM specification, chapter by chapter.' },
  { href: '/docs', label: 'Docs', note: 'Guides, the protocol, and the carbon CLI.' },
  { href: '/quickstart', label: 'Quickstart', note: 'Install carbon, sign in, and land a first lane.' },
];

export default function NotFound() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12 space-y-12 text-zinc-100">
      <SiteHeader />

      <section className="space-y-3">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">404</p>
        <h1 className="text-4xl font-bold tracking-tight text-white">This page is not in the record.</h1>
        <p className="max-w-3xl text-lg leading-relaxed text-zinc-300">
          It may have moved, or it never existed. One of these will get you back on track.
        </p>
      </section>

      <nav aria-label="Where to go" className="grid gap-4 sm:grid-cols-2">
        {PLACES.map((p) => (
          <Link
            key={p.href}
            href={p.href}
            className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5 transition hover:border-emerald-500/60 hover:bg-zinc-900"
          >
            <span className="block font-semibold text-white">{p.label} →</span>
            <span className="mt-1 block text-sm text-zinc-400">{p.note}</span>
          </Link>
        ))}
      </nav>

      <SiteFooter />
    </main>
  );
}
