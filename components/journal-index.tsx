import Link from 'next/link';
import { getSiteCopy } from '@/lib/content';
import { copyText } from '@/lib/site-copy';
import { cleanTag, collectTags, groupArchive, type JournalEntry } from '@/lib/journal-index';
import { ArticleRow } from './article-row';

const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' });
type IndexProps = { posts: readonly JournalEntry[] };

export function ArchiveTimeline({ posts }: IndexProps) {
  return (
    <section className="notes-page archive-page" aria-labelledby="archive-title">
      <header className="reading-heading">
        <h1 id="archive-title">Archives</h1>
        <p>{copyText('有些来自推演，有些来自凌晨的窗边。', getSiteCopy().entries)}</p>
      </header>
      <div className="archive-timeline">
        {groupArchive(posts).map(({ year, months }) => (
          <section className="archive-year" key={year} aria-labelledby={'year-' + year}>
            <h2 id={'year-' + year} className="num">{year}</h2>
            <div className="archive-months">
              {months.map(({ month, posts: entries }) => (
                <section className="archive-month" key={month} aria-label={year + '-' + month}>
                  <h3>{monthFormat.format(new Date(Date.UTC(2000, Number(month) - 1, 1)))}</h3>
                  <ol>
                    {entries.map(post => (
                      <li key={post.slug}>
                        <Link prefetch={false} href={'/posts/' + post.slug}>
                          <time className="num" dateTime={post.date}>{post.date.slice(5).replace('-', '.')}</time>
                          <span>{post.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                </section>
              ))}
            </div>
          </section>
        ))}
      </div>
      {!posts.length && <p className="notes-empty">No public notes yet.</p>}
    </section>
  );
}

export function TagIndex({ posts, selectedTag = '' }: IndexProps & { selectedTag?: string }) {
  const tags = collectTags(posts);
  const selected = cleanTag(selectedTag);
  const matching = selected ? posts.filter(post => post.tags.includes(selected)) : [];
  return (
    <section className="notes-page tags-page" aria-labelledby="tags-title">
      <header className="reading-heading"><h1 id="tags-title">Tags</h1></header>
      <nav className="tag-cloud" aria-label="All article tags">
        {tags.map(tag => (
          <Link className="glass-control" key={tag.name} href={'/tags?tag=' + encodeURIComponent(tag.name)}
            aria-current={selected === tag.name ? 'page' : undefined}>
            <span>{tag.name}</span>
            <span className="tag-frequency num" aria-label={tag.count + ' articles'}>{tag.count}</span>
          </Link>
        ))}
      </nav>
      {!tags.length && <p className="notes-empty">No tags yet.</p>}
      {selected && (
        <section className="tag-results" aria-labelledby="tag-results-heading">
          <header>
            <h2 id="tag-results-heading">{selected}</h2>
            <Link href="/tags">All tags</Link>
          </header>
          <div className="notes-list">
            {matching.map(post => <ArticleRow key={post.slug} post={post} />)}
            {!matching.length && <p className="notes-empty">No articles found.</p>}
          </div>
        </section>
      )}
    </section>
  );
}
