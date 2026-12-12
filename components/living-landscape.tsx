'use client';

import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { mountLake } from '@/lib/lake';

const preference = 'lucian-landscape-paused';

export default function LivingLandscape() {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof mountLake>>(null);
  const [available, setAvailable] = useState(true);
  const [paused, setPaused] = useState(() => {
    try { return localStorage.getItem(preference) === '1'; } catch { return false; }
  });

  useEffect(() => {
    if (!available || !host.current) return;
    const lake = mountLake(host.current, () => setAvailable(false));
    scene.current = lake;
    if (!lake) setAvailable(false);
    return () => {
      lake?.dispose();
      scene.current = null;
    };
  }, [available]);

  useEffect(() => { scene.current?.setPaused(paused); }, [paused]);

  if (!available) return null;
  const label = paused ? 'Play landscape animation' : 'Pause landscape animation';
  return (
    <>
      <div ref={host} className="lake-light" aria-hidden="true" data-glass-skip="" />
      <button type="button" className="landscape-toggle" aria-label={label} title={label}
        onClick={() => {
          setPaused(!paused);
          try { localStorage.setItem(preference, paused ? '0' : '1'); } catch {}
        }}>
        {paused ? <Play size={15} /> : <Pause size={15} />}
      </button>
    </>
  );
}
