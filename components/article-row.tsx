import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { JournalEntry } from '@/lib/journal-index';

export function ArticleRow({ post }: { post: JournalEntry }) {
  return (
    <Link className="note-entry" href={'/posts/' + post.slug} prefetch={false}>
      <div className="entry-copy">
        <div className="entry-details num">
          <time dateTime={post.date}>{post.date.replaceAll('-', '.')}</time>
          <span>{post.minutes} min read</span>
        </div>
        <h2>{post.title}</h2>
        {post.excerpt && <p>{post.excerpt}</p>}
        {post.tags.length > 0 && (
          <div className="note-tags">{post.tags.map(tag => <span key={tag}>#{tag}</span>)}</div>
        )}
      </div>
      <ArrowUpRight size={19} aria-hidden="true" />
    </Link>
  );
}
