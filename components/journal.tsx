'use client';

import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Braces, Coffee } from 'lucide-react';
import type { JournalEntry } from '@/lib/journal-index';
import { journalSection, postSection, type JournalSection } from '@/lib/post-section';
import { ArticleRow } from './article-row';
import { GlassButton, GlassTabs } from './glass-controls';
import { GlassSearch, type GlassSearchLayer } from './vendor/liquid-glass/glass-search';

const sections = [
  { value: 'tech', label: 'Tech', icon: <Braces /> },
  { value: 'life', label: 'Life', icon: <Coffee /> },
];
const options = [{ value: 'all', label: 'All' }, ...sections];
const pageSize = 5;

function chooseSection(value: string) {
  const url = new URL(location.href);
  if (value === journalSection(url.searchParams.getAll('category'))) return;
  if (value === 'all') url.searchParams.delete('category');
  else url.searchParams.set('category', value);
  history.pushState(null, '', url);
}

type JournalProps = { posts: readonly JournalEntry[] };

function ArticleSearch({ posts, section }: JournalProps & { section: JournalSection }) {
  const router = useRouter();
  const [index, setIndex] = useState<Record<string, string> | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');

  async function loadText(query: string) {
    if (!query.trim() || index || status === 'loading') return;
    setStatus('loading');
    try {
      const data = await import('@/lib/generated/bodies.json');
      setIndex(data.default);
      setStatus('idle');
    } catch {
      setStatus('error');
    }
  }

  const layers = useMemo<GlassSearchLayer[]>(() => sections
    .filter(layer => section === 'all' || layer.value === section)
    .map(layer => ({
      ...layer,
      items: posts.filter(post => postSection(post) === layer.value).map(post => ({
        value: post.slug,
        label: post.title,
        description: post.excerpt || undefined,
        keywords: [...post.tags, index?.[post.slug] ?? ''],
      })),
    })), [posts, section, index]);

  return (
    <GlassSearch key={section} className="journal-search" layers={layers} label="Search articles"
      placeholder="Search articles" limit={6} tint={0.65} blur={2}
      empty={status === 'loading' ? 'Searching articles…' : status === 'error' ? 'Full text unavailable. Try a title or tag.' : 'No articles found.'}
      onQueryChange={loadText} onAction={item => router.push('/posts/' + item.value)} />
  );
}

function Results({ posts, section }: JournalProps & { section: JournalSection }) {
  const [limit, setLimit] = useState(pageSize);
  return (
    <>
      <div className="notes-list" id="notes-results" role="tabpanel"
        aria-labelledby={'notes-results-' + section} aria-live="polite" tabIndex={0}>
        {posts.slice(0, limit).map(post => <ArticleRow key={post.slug} post={post} />)}
        {!posts.length && (
          <div className="notes-empty">
            {section === 'all' ? 'No articles yet.' : (
              <>
                <p>No articles in this category yet.</p>
                <button type="button" onClick={() => chooseSection('all')}>View all articles</button>
              </>
            )}
          </div>
        )}
      </div>
      {posts.length > limit && (
        <GlassButton className="notes-more" aria-controls="notes-results" onClick={() => setLimit(count => count + pageSize)}>
          Show more
        </GlassButton>
      )}
    </>
  );
}

export function Journal({ posts }: JournalProps) {
  const params = useSearchParams();
  const section = journalSection(params.getAll('category'));
  const visible = section === 'all' ? posts : posts.filter(post => postSection(post) === section);
  return (
    <section className="notes-page journal-page" aria-labelledby="journal-title">
      <header className="reading-heading"><h1 id="journal-title">Journal</h1></header>
      <div className="journal-controls">
        <GlassTabs value={section} label="Post categories" panel="notes-results" onChange={chooseSection} options={options} />
        <ArticleSearch section={section} posts={posts} />
      </div>
      <Results key={section} section={section} posts={visible} />
    </section>
  );
}
