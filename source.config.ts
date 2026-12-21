import { rehypeCodeDefaultOptions } from 'fumadocs-core/mdx-plugins';
import { defineConfig, defineDocs } from 'fumadocs-mdx/config';

export const docs = defineDocs({
  dir: 'content/docs',
});

export const spec = defineDocs({
  dir: 'content/spec',
});

// The specification's chapters carry normative JSON in fenced blocks of their
// own: the MCP tool definitions as `carbon-tool` (ITEM-1057) and the served
// API version as `carbon-api`. Shiki highlights both as JSON; without the
// aliases the build fails on the first chapter (ITEM-1081).
// Languages load lazily by the name a block gives, and an alias is not one
// Shiki can load, so JSON is loaded up front, beside the default ts and tsx.
export default defineConfig({
  mdxOptions: {
    rehypeCodeOptions: {
      ...rehypeCodeDefaultOptions,
      langs: ['ts', 'tsx', 'json'],
      langAlias: { 'carbon-tool': 'json', 'carbon-api': 'json' },
    },
  },
});
