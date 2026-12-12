import type { Post } from './types';

export type JournalEntry = Pick<Post, 'slug' | 'title' | 'date' | 'category' | 'tags' | 'excerpt'> & {
  minutes: number;
};

export function cleanTag(tag: string) {
  return tag.trim().replace(/^(?:#\s*)+/, '');
}

export function postTags(tags: readonly string[]) {
  return [...new Set(tags.map(cleanTag).filter(Boolean))];
}

export function collectTags(posts: readonly Pick<JournalEntry, 'tags'>[]) {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of postTags(post.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return Array.from(counts, ([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));
}

export function groupArchive(posts: readonly JournalEntry[]) {
  const years = new Map<string, Map<string, JournalEntry[]>>();
  const newestFirst = [...posts].sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  for (const post of newestFirst) {
    const [year, month] = post.date.split('-');
    const months = years.get(year) ?? new Map<string, JournalEntry[]>();
    const entries = months.get(month) ?? [];
    entries.push(post);
    months.set(month, entries);
    years.set(year, months);
  }
  return Array.from(years, ([year, months]) => ({
    year,
    months: Array.from(months, ([month, posts]) => ({ month, posts })),
  }));
}
