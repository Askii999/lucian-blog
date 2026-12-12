import Link from 'next/link';
import type { ReactNode } from 'react';
import { Rss, Mail } from 'lucide-react';
import { avatarSrcSet, getSettings } from '@/lib/content';
import { collectTags, type JournalEntry } from '@/lib/journal-index';
import { SiteCard } from './site-card';

function Github(){return <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .8a11.4 11.4 0 0 0-3.6 22.2c.6.1.8-.2.8-.5v-2.1c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.4-1.3-5.4-5.7 0-1.3.4-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.8 5.4-5.4 5.7.4.4.8 1.1.8 2.2v3.1c0 .3.2.6.8.5A11.4 11.4 0 0 0 12 .8Z"/></svg>;}

export function BlogContent({ posts, view, children }: {
  posts: readonly JournalEntry[];
  view: 'journal' | 'archives' | 'tags';
  children: ReactNode;
}) {
 const { author, email, github } = getSettings();
 const tagCount = collectTags(posts).length;
 return <div className="container reading-layout blog-desk">
  <aside className="author-index" aria-label="Author and indexes">
  <SiteCard className="author-card">
   <div className="author-identity"><span className="reading-avatar"><picture>
    {avatarSrcSet && <source type="image/webp" srcSet={avatarSrcSet} />}
    <img src="/images/lucian-profile-cutout.png" width="70" height="70" alt="" />
   </picture></span><h2>{author}</h2></div>
   <nav className="author-counts" aria-label="Journal indexes">
    <Link href="/blog" aria-current={view==='journal'?'page':undefined}>Journal</Link>
    <Link href="/archives" aria-current={view==='archives'?'page':undefined}><span>Archives</span><b className="num">{posts.length}</b></Link>
    <Link href="/tags" aria-current={view==='tags'?'page':undefined}><span>Tags</span><b className="num">{tagCount}</b></Link>
   </nav>
   <nav className="author-links" aria-label="Personal links">
    {github&&<a href={github} target="_blank" rel="noopener noreferrer"><Github/><span>GitHub</span></a>}
    <a href="/feed.xml"><Rss size={20} aria-hidden="true"/><span>RSS</span></a>
    {email&&<a href={'mailto:'+email}><Mail size={20} aria-hidden="true"/><span>Email</span></a>}
   </nav>
  </SiteCard>
  </aside>
  <SiteCard surface="journal" className="journal-card">{children}</SiteCard>
 </div>;
}
