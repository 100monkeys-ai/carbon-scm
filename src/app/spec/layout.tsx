import type { ReactNode } from 'react';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { specSource } from '@/lib/source';

export default function SpecLayoutWrapper({ children }: { children: ReactNode }) {
  return (
    <DocsLayout tree={specSource.pageTree} nav={{
        title: (
          <span className="flex items-center gap-2 font-semibold">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/carbon-mark.svg" alt="" width={22} height={22} />
            Carbon SCM Spec
          </span>
        ),
      }}>
      {children}
    </DocsLayout>
  );
}
