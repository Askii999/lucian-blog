import type {Post} from './types';

export type JournalSection = 'all' | 'tech' | 'life';

export function journalSection(category: string | string[] | undefined): JournalSection {
  const value = Array.isArray(category) ? (category.length === 1 ? category[0] : undefined) : category;
  return value === 'tech' || value === 'life' ? value : 'all';
}

// Existing CMS categories stay intact; group them only for reader navigation.
export function postSection(post: Pick<Post, 'category'>): 'tech' | 'life' {
  return /技术|创造|开发|编程|算法|tech|code/i.test(post.category) ? 'tech' : 'life';
}
