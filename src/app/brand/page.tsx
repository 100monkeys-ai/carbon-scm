/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader, SiteFooter } from '@/components/SiteChrome';
import { pageMetadata } from '@/lib/metadata';

export const metadata: Metadata = pageMetadata({
  title: 'Brand: the Carbon logo',
  description:
    'The Carbon logo and mark in SVG and PNG, light, dark and one-colour, free to use under CC BY 4.0 when you write about Carbon SCM or build on it.',
  path: '/brand',
});

interface Asset {
  name: string;
  file: string;
  png: string;
  pngLabel: string;
  surface: 'dark' | 'light';
}

const LOGOS: Asset[] = [
  { name: 'Logo, for dark backgrounds', file: 'carbon-logo-dark.svg', png: 'carbon-logo-dark-200h.png', pngLabel: 'PNG, 200 px high', surface: 'dark' },
  { name: 'Logo, for light backgrounds', file: 'carbon-logo.svg', png: 'carbon-logo-200h.png', pngLabel: 'PNG, 200 px high', surface: 'light' },
  { name: 'Logo, one colour, white', file: 'carbon-logo-mono-dark.svg', png: 'carbon-logo-mono-dark-200h.png', pngLabel: 'PNG, 200 px high', surface: 'dark' },
  { name: 'Logo, one colour, black', file: 'carbon-logo-mono-light.svg', png: 'carbon-logo-mono-light-200h.png', pngLabel: 'PNG, 200 px high', surface: 'light' },
];

const MARKS: Asset[] = [
  { name: 'Mark', file: 'carbon-mark.svg', png: 'carbon-mark-512.png', pngLabel: 'PNG, 512 px', surface: 'dark' },
  { name: 'Mark, one colour, on dark', file: 'carbon-mark-mono-light.svg', png: 'carbon-mark-mono-light-512.png', pngLabel: 'PNG, 512 px', surface: 'dark' },
  { name: 'Mark, one colour, on light', file: 'carbon-mark-mono-dark.svg', png: 'carbon-mark-mono-dark-512.png', pngLabel: 'PNG, 512 px', surface: 'light' },
];

const COLORS = [
  { name: 'Carbon green', hex: '#10B981', swatch: 'bg-[#10b981]' },
  { name: 'Carbon black', hex: '#09090B', swatch: 'bg-[#09090b] ring-1 ring-zinc-700' },
  { name: 'White', hex: '#FFFFFF', swatch: 'bg-white' },
];

function AssetCard({ asset, tall }: { asset: Asset; tall?: boolean }) {
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800">
      <div
        className={`flex items-center justify-center p-8 ${tall ? 'h-48' : 'h-36'} ${
          asset.surface === 'dark' ? 'bg-zinc-950' : 'bg-white'
        }`}
      >
        <img src={`/brand/${asset.file}`} alt={asset.name} className={tall ? 'h-28 w-auto' : 'h-14 w-auto'} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 bg-zinc-900/60 px-4 py-3 text-xs">
        <span className="font-medium text-zinc-200">{asset.name}</span>
        <span className="flex gap-3 font-mono">
          <a href={`/brand/${asset.file}`} download className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300">SVG</a>
          <a href={`/brand/${asset.png}`} download className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300">{asset.pngLabel}</a>
        </span>
      </div>
    </div>
  );
}

export default function BrandPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-14 px-6 py-12">
      <SiteHeader />

      <section className="space-y-4">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">Brand</p>
        <h1 className="text-4xl font-bold tracking-tight text-white">The Carbon logo</h1>
        <p className="max-w-3xl text-lg leading-relaxed text-zinc-300">
          A carbon ring around a C, with the record at its centre. Use it when you write about Carbon SCM, teach it,
          or build something that implements or speaks the{' '}
          <Link href="/spec" className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300">specification</Link>.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-white">Logo</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {LOGOS.map((a) => (
            <AssetCard key={a.file} asset={a} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-white">Mark</h2>
        <p className="max-w-3xl text-sm leading-relaxed text-zinc-300">
          The mark alone, for avatars, favicons, badges and anywhere the name is already beside it.
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          {MARKS.map((a) => (
            <AssetCard key={a.file} asset={a} tall />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-white">Colours</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {COLORS.map((c) => (
            <div key={c.hex} className="flex items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
              <span className={`h-12 w-12 shrink-0 rounded-lg ${c.swatch}`} />
              <span>
                <span className="block text-sm font-medium text-white">{c.name}</span>
                <span className="block font-mono text-xs text-zinc-400">{c.hex}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
          <h2 className="text-lg font-semibold text-white">Using it</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-300">
            <li>Keep clear space around the logo of at least half the mark&apos;s height.</li>
            <li>Use the green mark on dark or light backgrounds, or a one-colour version where colour is not available.</li>
            <li>Do not recolour, stretch, rotate, outline or add effects to the mark, and do not set the word in another typeface.</li>
            <li>Below 32 pixels, use the favicon at <a href="/icon.svg" className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300">/icon.svg</a>, drawn with heavier strokes for small sizes.</li>
          </ul>
        </div>
        <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
          <h2 className="text-lg font-semibold text-white">Licence</h2>
          <p className="text-sm leading-relaxed text-zinc-300">
            The logo files on this page are licensed under{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/" className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300">
              Creative Commons Attribution 4.0
            </a>
            , the licence of the specification&apos;s text. Attribute them to 100monkeys AI, Inc.
          </p>
          <p className="text-sm leading-relaxed text-zinc-300">
            The licence covers the artwork, not the name. You may use the logo to say truthfully that something is
            about Carbon SCM, implements its specification or works with it, but not in a way that suggests we made
            or endorse your product (see{' '}
            <Link href="/docs/licensing" className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300">Licensing</Link>).
          </p>
          <p className="text-sm leading-relaxed text-zinc-300">
            The wordmark is set in Inter Display Bold (SIL Open Font License) and converted to outlines.
          </p>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
