import { getPosts, getSettings } from '@/lib/content';
import { renderFeed } from '@/lib/feed';

export const dynamic = 'force-dynamic';
const feed = renderFeed(getPosts(), getSettings());

export function GET() {
  return new Response(feed, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'no-cache' } });
}
