import { getPosts } from '@/lib/content';
import { renderSitemap } from '@/lib/feed';

export const dynamic = 'force-dynamic';
const sitemap = renderSitemap(getPosts());

export function GET() {
  return new Response(sitemap, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
