import { BenchArt } from '@/components/bench-art';
import { SiteCard } from '@/components/site-card';

export const metadata = { title: 'Explore', alternates: { canonical: '/explore' } };

const experiments = [
  { kind: 'reading', title: 'Stacked panels', hint: 'Move up and down to lift the layers.' },
  { kind: 'markdown', title: 'Modules', hint: 'Move across the blocks to shift their height.' },
  { kind: 'palette', title: 'Elastic staircase', hint: 'Sweep sideways to send a wave through the steps.' },
] as const;

export default function ExplorePage() {
  return (
    <section className="explore-page container page-spacing" id="experiments" aria-labelledby="experiments-heading">
      <header className="page-heading"><h1 id="experiments-heading">Explore</h1></header>
      <div className="experiment-sculptures">
        {experiments.map(({ kind, title, hint }) => (
          <SiteCard key={kind} className="experiment-sculpture">
            <BenchArt kind={kind} title={title} />
            <h2>{title}</h2>
            <p>{hint}</p>
          </SiteCard>
        ))}
      </div>
    </section>
  );
}
