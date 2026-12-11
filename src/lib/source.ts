import { loader } from 'fumadocs-core/source';
import { docs, spec } from '@/.source';

export const source = loader({
  baseUrl: '/docs',
  source: docs.toFumadocsSource(),
});

export const specSource = loader({
  baseUrl: '/spec',
  source: spec.toFumadocsSource(),
});
