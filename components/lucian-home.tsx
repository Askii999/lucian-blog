import { GlassLink } from './glass-controls';
import { LucianSignature } from './lucian-signature';
import { ArrowRight } from 'lucide-react';

export function LucianHome() {
  return (
    <section className="glass-hero" aria-labelledby="welcome-title">
      <div className="hero-inner container">
        <LucianSignature />
        <GlassLink className="hero-journal" href="/blog">Read the journal <ArrowRight size={18} /></GlassLink>
      </div>
    </section>
  );
}
