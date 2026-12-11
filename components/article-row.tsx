import { ArrowUpRight } from 'lucide-react';
import { postTags } from '@/lib/journal-index';
import type { Post } from '@/lib/types';

export function ArticleRow({ post }: { post: Post }) {
  const tags = postTags(post.tags);
  return (
    <a className="note-entry" href={'/posts/' + post.slug}>
      <div className="entry-copy">
        <h2>{post.title}</h2>
        {tags.length > 0 && <div className="note-tags">{tags.map(tag => <span key={tag}>{tag}</span>)}</div>}
      </div>
      <span className="entry-tail">
        <time className="entry-date num" dateTime={post.date}>{post.date.replaceAll('-', '.')}</time>
        <ArrowUpRight size={17} aria-hidden="true" />
      </span>
    </a>
  );
}
