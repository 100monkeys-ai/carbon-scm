export interface NavLinkItem {
  label: string;
  href: string;
  external?: boolean;
}

export const TOP_NAV_LINKS: NavLinkItem[] = [
  { label: 'Docs', href: '/docs' },
  { label: 'Manifesto', href: '/docs/manifesto' },
  { label: 'Primitives', href: '/docs/primitives/record' },
  { label: 'Specification', href: '/spec' },
  { label: 'CLI', href: '/docs/cli' },
  { label: 'MCP API', href: '/docs/api' },
  { label: 'Ecosystem', href: '/ecosystem' },
  { label: 'Licensing', href: '/docs/licensing' },
  { label: 'Quickstart', href: '/docs/quickstart' },
  { label: 'Carbon Forge Cloud', href: 'https://carbonforge.dev', external: true },
];
