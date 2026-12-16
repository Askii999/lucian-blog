'use client';

import { useContext, useLayoutEffect, useRef, useState } from 'react';
import { strokes, writeGreeting } from '@/lib/greeting-motion';
import { GreetingReady, useMotion } from './atmosphere';

const greeting = 'Hello, I’m Lucian.';

export function LucianSignature() {
  const ready = useContext(GreetingReady);
  const { enabled } = useMotion();
  const signature = useRef<SVGSVGElement>(null);
  const [finished, setFinished] = useState(false);

  useLayoutEffect(() => {
    if (finished || !signature.current) return;
    if (!enabled) {
      setFinished(true);
      return;
    }
    if (!ready) return;
    const paths = Array.from(signature.current.querySelectorAll('path'));
    return writeGreeting(paths, () => setFinished(true));
  }, [ready, enabled, finished]);

  return (
    <h1 id="welcome-title" aria-label={greeting}>
      <svg ref={signature} className="hero-signature" data-waiting={!ready && !finished || undefined}
        aria-hidden="true" viewBox="178 332 446 176"
        fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round">
        {strokes.map(([d], index) => (
          <path key={d} d={d} pathLength={1} strokeWidth={index < 8 ? 1.85 : index === strokes.length - 1 ? 5 : 3} />
        ))}
      </svg>
    </h1>
  );
}
