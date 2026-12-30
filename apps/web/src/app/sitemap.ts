import type { MetadataRoute } from 'next';
import { DOCS } from '@/lib/docs';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', ...DOCS.map((d) => `/docs/${d.slug}`)].map((path) => ({ url: SITE_URL + path }));
}
