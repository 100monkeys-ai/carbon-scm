import type { ReactNode } from 'react';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { specSource } from '@/lib/source';

export default function SpecLayoutWrapper({ children }: { children: ReactNode }) {
  return (
    <DocsLayout tree={specSource.pageTree} nav={{ title: 'Carbon SCM Spec' }}>
      {children}
    </DocsLayout>
  );
}
