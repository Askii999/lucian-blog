import type { JournalEntry } from './journal-index';

export function indexPosts(posts: readonly JournalEntry[]) {
  const bySlug = new Map(posts.map((post, index) => [post.slug, {
    post,
    newer: posts[index - 1],
    older: posts[index + 1],
  }]));
  return {
    getPosts: () => posts,
    getPost: (slug: string) => bySlug.get(slug),
  };
}
