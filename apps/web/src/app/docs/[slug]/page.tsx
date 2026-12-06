import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BRAND } from '@fulcrum/brand';
import { DocArticle } from '@/components/docs/DocArticle';
import { DOCS, docBySlug } from '@/lib/docs';

export const dynamicParams = false;

export function generateStaticParams() {
  return DOCS.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = docBySlug(slug);
  return { title: `${doc?.title ?? 'Docs'} · ${BRAND.name} docs`, description: doc?.summary ?? '' };
}

export default async function DocRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = docBySlug(slug);
  if (!doc) notFound();
  return <DocArticle doc={doc} />;
}
