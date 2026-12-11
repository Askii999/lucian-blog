import { BenchArt } from './bench-art';

const experiments = [
  { kind: 'reading', title: 'Stacked panels', hint: 'Hover or tap to feel the layers respond' },
  { kind: 'markdown', title: 'Modules', hint: 'A small study in grids and arrangement' },
  { kind: 'palette', title: 'Elastic staircase', hint: 'Transitions with a little spring and damping' },
] as const;

export function PaperExperiments() {
  return (
    <section className="explore-experiments" id="experiments" aria-labelledby="experiments-heading">
      <h2 id="experiments-heading">Experiments</h2>
      <div className="experiment-sculptures">{experiments.map(({ kind, title, hint }) => (
        <figure className="experiment-sculpture stock" key={kind} aria-label={title}>
          <span className="experiment-block-art"><BenchArt kind={kind} /></span>
          <figcaption><span>{title}</span><span>{hint}</span></figcaption>
        </figure>
      ))}</div>
    </section>
  );
}
