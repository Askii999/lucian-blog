import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import type { JournalEntry } from '@/lib/journal-index';
import type { GiscusConfig } from '@/lib/giscus';
import { GithubComments } from './github-comments';
import { Markdown } from './markdown';
import { ReaderActions } from './reader-actions';

type ReaderProps = {
  content: string;
  post: JournalEntry;
  older?: JournalEntry;
  newer?: JournalEntry;
  giscus: GiscusConfig | null;
};

export function Reader({ content, post, older, newer, giscus }: ReaderProps) {
  return (
    <div className="container note-reader" data-category={post.category}>
      <article className="reading-sheet" aria-labelledby="article-title">
        <ReaderActions key={post.slug} />
        <header className="note-title">
          <h1 id="article-title">{post.title}</h1>
          <div className="note-meta num">
            <time dateTime={post.date}>{post.date.replaceAll('-', '.')}</time>
            <span>{post.minutes} min read</span>
            {post.tags.map(tag => (
              <Link key={tag} href={'/tags?tag=' + encodeURIComponent(tag)}>#{tag}</Link>
            ))}
          </div>
        </header>
        <div className="note-content"><Markdown content={content} /></div>
        <nav className="article-navigation" aria-label="Article navigation">
          {newer && (
            <Link href={'/posts/' + newer.slug} prefetch={false}>
              <span><ArrowLeft size={15} /> Newer</span>{newer.title}
            </Link>
          )}
          <a className="back-to-top" href="#main" aria-label="Back to top"><ArrowUp size={18} /></a>
          {older && (
            <Link className="older-article" href={'/posts/' + older.slug} prefetch={false}>
              <span>Older <ArrowRight size={15} /></span>{older.title}
            </Link>
          )}
        </nav>
      </article>
      <GithubComments key={post.slug} slug={post.slug} config={giscus} />
    </div>
  );
}
