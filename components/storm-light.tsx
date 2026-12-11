'use client';

import { useEffect, useRef } from 'react';
import { useMotion } from './atmosphere';

const sky = {
  type: 'SKY',
  width: 1920,
  height: 1080,
  aspect: 16 / 9,
  speed: 30,
  startT: 20.75,
  blur: 0,
  fieldBlur: 0,
  divs: null,
};

const stormLight = {
  ...sky,
  grain: 8,
  stops: ['#E8EAEE', '#B7BDC9', '#8C94A4', '#596273'],
  params: { distortion: 62, scale: 52, swirl: 58 },
};

const inkSky = {
  ...sky,
  speed: 24,
  grain: 10,
  stops: ['#F2F2F0', '#C4C6C9', '#8E9094', '#55585E'],
  params: { distortion: 58, scale: 48, swirl: 44 },
};

export function StormLight({ active = true }: { active?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const { enabled } = useMotion();

  useEffect(() => {
    const field = host.current;
    if (!field || !active) return;
    const root = document.documentElement;
    let disposed = false;
    let observer: MutationObserver | undefined;
    let stop: (() => void) | undefined;
    import('@/lib/storm-light.mjs').then(({ mountGradient }) => {
      if (disposed) return;
      let recipe: typeof stormLight | undefined;
      const sync = () => {
        const next = root.dataset.theme === 'dark' ? inkSky : stormLight;
        if (next === recipe) return;
        stop?.();
        recipe = next;
        stop = mountGradient(field, { ...next, animated: enabled });
      };
      observer = new MutationObserver(sync);
      observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
      sync();
    }).catch(() => {});
    return () => {
      disposed = true;
      observer?.disconnect();
      stop?.();
    };
  }, [active, enabled]);

  return <div className="storm-light" aria-hidden="true"><div ref={host} className="storm-light-field" /></div>;
}
