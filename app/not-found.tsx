import { GlassLink } from '@/components/glass-controls';

export default function NotFound() {
  return (
    <section className="notes-page">
      <h1>Page not found</h1>
      <GlassLink href="/blog">Back to Journal</GlassLink>
    </section>
  );
}
