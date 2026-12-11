import { postTags } from '@/lib/journal-index';
import { readingMinutes, type Post } from '@/lib/types';
import type { GiscusConfig } from '@/lib/giscus';
import { GithubComments } from './github-comments';
import { Markdown } from './markdown';
import { ReaderActions } from './reader-actions';

export function Reader({ post, giscus }: { post: Post; giscus: GiscusConfig | null }) {
  return (
    <div className="container note-reader">
      <header className="note-title">
        <h1 className="text-center">{post.title}</h1>
        <div className="note-meta">
          <div className="note-meta-summary">
            <time className="num" dateTime={post.date}>{post.date.replaceAll('-', '.')}</time>
            <span><span className="num">{readingMinutes(post.content)}</span> min read</span>
          </div>
          <div className="note-meta-tags">{postTags(post.tags).map(tag => (
            <a className="glass-control" key={tag} href={'/tags?tag=' + encodeURIComponent(tag)}>
              {tag}
            </a>
          ))}</div>
        </div>
      </header>
      <div className="note-content">
        <ReaderActions key={post.slug} />
        <article><Markdown content={post.content} /></article>
      </div>
      <GithubComments slug={post.slug} config={giscus} />
    </div>
  );
}
