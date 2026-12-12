import { GlassLink } from './glass-controls';
import { ArrowRight } from 'lucide-react';
import { HomeTitleLine } from './blur-heading';

export function LucianHome() {
  return (
    <section className="glass-hero" aria-labelledby="welcome-title">
      <div className="hero-inner container">
        <h1 id="welcome-title" aria-label="Hello, I’m Lucian.">
          <HomeTitleLine className="hero-title-line">Hello,</HomeTitleLine>
          <HomeTitleLine className="hero-title-line hero-signature" delay={460}>I’m Lucian.</HomeTitleLine>
        </h1>
        <GlassLink className="hero-journal" href="/blog">Read the journal <ArrowRight size={18} /></GlassLink>
      </div>
    </section>
  );
}
