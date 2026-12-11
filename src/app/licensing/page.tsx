import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/metadata';
import { SiteHeader, SiteFooter } from '@/components/SiteChrome';
import { SplitLicenseMatrix } from '@/components/SplitLicenseMatrix';

export const metadata: Metadata = pageMetadata({
  title: 'Split Licensing & Governance',
  description:
    'An open specification (CC BY 4.0, Apache 2.0 code and test vectors, royalty-free patent licence); Apache 2.0 for SEAL and client/MCP adapters; AGPLv3 + Commercial Dual-License for the Carbon SCM Core Engine.',
  path: '/licensing',
});

export default function LicensingPage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12 space-y-12 text-zinc-100">
      <SiteHeader />

      <section className="space-y-3">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
          Licensing &amp; Governance
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-white">
          Open Source Forever. Zero Copyleft Friction for Clients.
        </h1>
        <p className="max-w-3xl text-lg leading-relaxed text-zinc-300">
          The specification is open: its text under <strong className="text-white">CC BY 4.0</strong>, its code samples and test vectors under <strong className="text-white">Apache 2.0</strong>, with a royalty-free patent licence to implement it. Carbon SCM separates permissive verification and client protocol layers (<strong className="text-white">Apache 2.0</strong>) from the self-hostable core server engine (<strong className="text-white">AGPLv3 + Commercial Dual-License</strong>).
        </p>
      </section>

      <SplitLicenseMatrix />

      <SiteFooter />
    </main>
  );
}
