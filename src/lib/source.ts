import { loader } from 'fumadocs-core/source';
import { docs, spec } from 'fumadocs:collections/server';

export const source = loader({
  baseUrl: '/docs',
  source: docs.toFumadocsSource(),
});

export const specSource = loader({
  baseUrl: '/spec',
  source: spec.toFumadocsSource(),
});
