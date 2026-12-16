import { getSettings } from '@/lib/content';
import { Markdown } from '@/components/markdown';
import { SiteCard } from '@/components/site-card';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'About', alternates: { canonical: '/about' } };

export default function About() {
  const { about } = getSettings();
  return (
    <div className="container notes-about about-document">
      <SiteCard surface="prose" className="about-writing">
        <header className="reading-heading"><h1 id="about-heading">About</h1></header>
        <section className="about-prose" lang="zh-CN" tabIndex={0} aria-labelledby="about-heading">
          <Markdown content={about} />
        </section>
      </SiteCard>
    </div>
  );
}
