'use client';

import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { mountOcean } from '@/lib/ocean';

const preference = 'lucian-landscape-paused';

export default function LivingLandscape({ room }: { room: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof mountOcean>>(null);
  const [available, setAvailable] = useState(true);
  const [paused, setPaused] = useState(() => {
    try { return localStorage.getItem(preference) === '1'; } catch { return false; }
  });

  useEffect(() => {
    if (!available || !host.current) return;
    const ocean = mountOcean(host.current, () => setAvailable(false), room);
    scene.current = ocean;
    if (!ocean) setAvailable(false);
    return () => {
      ocean?.dispose();
      scene.current = null;
    };
  }, [available, room]);

  useEffect(() => { scene.current?.setPaused(paused); }, [paused, room]);

  if (!available) return null;
  const label = (paused ? 'Play' : 'Pause') + (room ? ' curtain animation' : ' ocean animation');
  return (
    <>
      <div ref={host} className="ocean-light" aria-hidden="true" data-glass-skip="" />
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
