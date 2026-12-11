import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { RootProvider } from 'fumadocs-ui/provider';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://carbon-scm.com'),
  title: {
    default: 'Carbon SCM — Relational Source Control for Concurrent AI Agents',
    template: '%s · Carbon SCM',
  },
  description:
    'The commit is a call. The record is the store. Git is a phenotype. Open-source specification hub and developer portal for Carbon SCM.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">
        <RootProvider theme={{ defaultTheme: 'dark' }}>{children}</RootProvider>
      </body>
    </html>
  );
}
