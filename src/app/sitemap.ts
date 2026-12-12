import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/metadata';
import { source, specSource } from '@/lib/source';

/** The hand-written routes under src/app; docs and spec pages come from their sources. */
const STATIC_PATHS = [
  '/',
  '/brand',
  '/ecosystem',
  '/licensing',
  '/manifesto',
  '/primitives',
  '/protocol',
  '/quickstart',
  '/spec',
];

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = new Set<string>([
    ...STATIC_PATHS,
    ...source.getPages().map((page) => page.url),
    ...specSource.getPages().map((page) => page.url),
  ]);

  return [...paths].map((path) => ({
    url: path === '/' ? SITE_URL : `${SITE_URL}${path}`,
  }));
}
