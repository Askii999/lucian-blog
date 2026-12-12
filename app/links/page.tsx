import { ArrowUpRight } from 'lucide-react';
import { SiteCard } from '@/components/site-card';
import { getFriends } from '@/lib/content';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Friends', alternates: { canonical: '/links' } };

export default function Links() {
  const friends = getFriends();
  return (
    <section className="container neighbours-page">
      <header className="reading-heading"><h1>Friends</h1></header>
      <div className="neighbour-grid">
        {friends.map(friend => (
          <SiteCard className="neighbour-card" key={friend.link}>
            <a className="neighbour-main" href={friend.link} target="_blank" rel="noopener noreferrer">
              <span className="neighbour-avatar" aria-hidden="true">
                <img src={friend.avatar} width="80" height="80" alt="" loading="lazy" referrerPolicy="no-referrer" />
              </span>
              <div className="neighbour-copy"><h2>{friend.name}</h2><p>{friend.desc}</p></div>
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
          </SiteCard>
        ))}
      </div>
      {!friends.length && <p className="notes-empty">No links yet.</p>}
    </section>
  );
}
