import type { Metadata } from 'next';
import { BRAND } from '@fulcrum/brand';
import { DocArticle } from '@/components/docs/DocArticle';
import { DOCS } from '@/lib/docs';

export const metadata: Metadata = {
  title: `Docs · ${BRAND.name}`,
  alternates: { canonical: '/docs/overview' },
};

export default function DocsIndex() {
  const first = DOCS[0];
  return first ? <DocArticle doc={first} /> : null;
}
