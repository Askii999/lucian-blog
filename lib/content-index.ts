import type { Post } from './types';

export function indexPosts(posts: readonly Post[]) {
  const bySlug = new Map(posts.map(post => [post.slug, post]));
  const published = posts.filter(post => post.published);
  return {
    getPosts(all = false): readonly Post[] {
      return all ? posts : published;
    },
    getPost(slug: string, all = false) {
      const post = bySlug.get(slug);
      return post && (all || post.published) ? post : undefined;
    },
  };
}
