import type { ReactNode } from 'react';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { source } from '@/lib/source';

export default function DocsLayoutWrapper({ children }: { children: ReactNode }) {
  return (
    <DocsLayout tree={source.pageTree} nav={{
        title: (
          <span className="flex items-center gap-2 font-semibold">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/carbon-mark.svg" alt="" width={22} height={22} />
            Carbon SCM Docs
          </span>
        ),
      }}>
      {children}
    </DocsLayout>
  );
}
