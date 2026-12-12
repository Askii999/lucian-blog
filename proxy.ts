import { NextResponse, type NextRequest } from 'next/server';
import { siteOrigin } from './lib/feed';

const canonical = new URL(siteOrigin);

export function proxy(request: NextRequest) {
  const { hostname, pathname, search } = request.nextUrl;
  if (hostname !== 'www.' + canonical.hostname) return NextResponse.next();
  const target = new URL(canonical);
  target.pathname = pathname;
  target.search = search;
  return NextResponse.redirect(target, 308);
}
