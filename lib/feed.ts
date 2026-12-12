import type { JournalEntry } from './journal-index';
import type { Settings } from './types';

export const siteOrigin = 'https://lucian.me.uk';
export const publicPages = ['/', '/blog', '/archives', '/tags', '/explore', '/links', '/about'] as const;
export const foloVerification = '<!-- feedId:1369752895796167558 userId:1359627956127800983 -->';

const entities: Record<string, string> = {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;', '\r': '&#13;',
};

export function xmlText(text: string) {
  return text.replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '\uFFFD')
    .replace(/[&<>"'\r]/g, character => entities[character]);
}

export function renderFeed(posts: readonly JournalEntry[], settings: Pick<Settings, 'author' | 'intro'>) {
  const items = posts.map(post => {
    const link = xmlText(siteOrigin + '/posts/' + post.slug);
    const published = new Date(post.date + 'T00:00:00+08:00').toUTCString();
    return '<item><title>' + xmlText(post.title) + '</title><link>' + link
      + '</link><guid isPermaLink="true">' + link + '</guid><description>' + xmlText(post.excerpt)
      + '</description><category>' + xmlText(post.tags[0] || '') + '</category><pubDate>' + published + '</pubDate></item>';
  });
  return '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>' + xmlText(settings.author)
    + ' · 手记</title><link>' + siteOrigin + '</link><description>' + xmlText(settings.intro + ' ' + foloVerification)
    + '</description><language>zh-CN</language>' + items.join('') + '</channel></rss>';
}

export function renderSitemap(posts: readonly JournalEntry[]) {
  const pages = [...publicPages, ...posts.map(post => '/posts/' + post.slug)];
  return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
    + pages.map(page => '<url><loc>' + xmlText(siteOrigin + page) + '</loc></url>').join('') + '</urlset>';
}
