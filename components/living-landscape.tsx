'use client';

import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { mountOcean } from '@/lib/ocean';
import { useMotion } from './atmosphere';

const preference = 'lucian-landscape-paused';

export default function LivingLandscape({ room, journal }: { room: boolean; journal: boolean }) {
  const { enabled } = useMotion();
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof mountOcean>>(null);
  const [fallback, setFallback] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    // Journal starts still on each visit. Its own play button never changes the other pages.
    let play = enabled && !journal;
    try { play = play && localStorage.getItem(preference) !== '1'; } catch {}
    setPlaying(play);
  }, [enabled, journal]);

  useEffect(() => {
    if (playing) setStarted(true);
    scene.current?.setPaused(!playing);
  }, [playing]);

  useEffect(() => {
    if (!started || fallback) return;
    let disposed = false;
    const unavailable = () => { if (!disposed) setFallback(true); };
    void import('@/lib/ocean').then(({ mountOcean }) => {
      if (disposed || !host.current) return;
      scene.current = mountOcean(host.current, unavailable, room);
      if (!scene.current) unavailable();
      else scene.current.setPaused(host.current.dataset.paused === 'true');
    }).catch(unavailable);
    return () => {
      disposed = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [started, fallback, room]);

  const animation = fallback ? 'background light' : room ? 'curtain' : 'ocean';
  const label = (playing ? 'Pause ' : 'Play ') + animation + ' animation';
  return (
    <>
      <div ref={host} className="ocean-light" aria-hidden="true" data-glass-skip=""
        data-paused={!playing} data-fallback={fallback || undefined} />
      <button type="button" className="landscape-toggle" aria-label={label} title={label}
        onClick={() => {
          setPlaying(!playing);
          if (!journal && enabled) {
            try { localStorage.setItem(preference, playing ? '1' : '0'); } catch {}
          }
        }}>
        {playing ? <Pause size={15} /> : <Play size={15} />}
      </button>
    </>
  );
}
