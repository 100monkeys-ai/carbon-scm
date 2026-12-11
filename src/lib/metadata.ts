import type { Metadata } from 'next';

export const SITE_URL = 'https://carbon-scm.com';
export const SITE_NAME = 'Carbon SCM';
export const SITE_TITLE = 'Carbon SCM: source control for AI agents';
export const SITE_DESCRIPTION =
  'An open standard for source control built for agents. The commit is a call. The record is the store. Git is a phenotype.';

/**
 * A page's metadata with its Open Graph and Twitter cards. A page that sets
 * `openGraph` replaces the root's whole object, so every page states the site
 * name, type, locale and share image again: a page's `openGraph` also hides
 * the file-based `opengraph-image.png`, which only the root keeps.
 */
export const SHARE_IMAGE = {
  url: '/og.png',
  width: 1200,
  height: 630,
  alt: 'Carbon SCM: source control for AI agents. An open standard. The commit is a call. The record is the store. Git is a phenotype.',
};

export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description?: string;
  path: string;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: 'en_US',
      url: path,
      title: `${title} · ${SITE_NAME}`,
      description,
      images: [SHARE_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} · ${SITE_NAME}`,
      description,
      images: [SHARE_IMAGE],
    },
  };
}
