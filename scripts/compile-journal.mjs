import { fromMarkdown } from 'mdast-util-from-markdown';
import { toString } from 'mdast-util-to-string';
import { postTags } from '../lib/journal-index.ts';
import { readingMinutes } from '../lib/types.ts';

export function articleIntro({ excerpt, content }) {
  if (excerpt.trim()) return excerpt.trim();
  for (const node of fromMarkdown(content).children) {
    if (node.type !== 'paragraph' && node.type !== 'blockquote') continue;
    const text = toString(node, { includeImageAlt: false, includeHtml: false }).replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const chars = Array.from(text);
    return chars.length > 120 ? chars.slice(0, 120).join('') + '…' : text;
  }
  return '';
}

export function journalEntry(post) {
  const { slug, title, date, category } = post;
  return {
    slug, title, date, category,
    tags: postTags(post.tags),
    excerpt: articleIntro(post),
    minutes: readingMinutes(post.content),
  };
}

export function compileJournal(posts) {
  const published = posts.filter(post => post.published);
  return {
    entries: published.map(journalEntry),
    bodies: Object.fromEntries(published.map(post => [post.slug, post.content])),
  };
}
