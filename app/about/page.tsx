import { getSettings } from '@/lib/content';
import { Markdown } from '@/components/markdown';
import { ReadingGlassCard } from '@/components/glass-controls';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'About', alternates: { canonical: '/about' } };

export default function About() {
  const settings = getSettings();
  const content = settings.about
    .replaceAll('{{email}}', settings.email?.trim() || 'upzxzkq@gmail.com')
    .replaceAll('{{github}}', settings.github?.trim() || 'https://github.com');
  return (
    <div className="container notes-about about-document">
      <ReadingGlassCard className="about-writing">
        <header className="reading-heading"><h1>About</h1></header>
        <section className="about-prose" lang="zh-CN"><Markdown content={content} /></section>
      </ReadingGlassCard>
    </div>
  );
}
