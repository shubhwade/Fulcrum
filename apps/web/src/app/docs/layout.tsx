import type { ReactNode } from 'react';
import { DocsSidebar } from '@/components/docs/DocsSidebar';
import { Footer } from '@/components/site/Footer';
import { Nav } from '@/components/site/Nav';

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Nav home={false} />
      <div className="border-b border-line">
        <div className="frame grid grid-cols-1 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <aside className="border-b border-line lg:border-r lg:border-b-0">
            <DocsSidebar />
          </aside>
          <main id="main">{children}</main>
        </div>
      </div>
      <Footer />
    </>
  );
}
