'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Volume2, VolumeX } from 'lucide-react';
import LivingLandscape from './living-landscape';
import { MusicControl, useMusic } from './music';
import { advanceOpening, gatherMs, tunnelFlightDuration, type OpeningStage } from '@/lib/opening-tunnel-motion';
import { openingSessionKey } from '@/lib/theme-bootstrap';
import { GreetingReady, useMotion } from './atmosphere';
import { landscapeStyle, prepareLandscape } from '@/lib/landscape';

function OpeningTunnel({ stage }: { stage: OpeningStage }) {
  const ref = useRef<HTMLDivElement>(null);
  const start = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (stage !== 'idle' && start.current === null) start.current = performance.now();
  }, [stage]);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    let disposed = false;
    let fallbackStarted = false;
    let stop: (() => void) | undefined;
    const getStart = () => start.current;
    const fallback = () => {
      if (disposed || fallbackStarted) return;
      fallbackStarted = true;
      stop?.();
      stop = undefined;
      host.replaceChildren();
      import('@/lib/opening-tunnel-canvas').then(({ playCanvasTunnel }) => {
        if (!disposed) stop = playCanvasTunnel(host, getStart);
      }).catch(() => { /* The CSS ocean still dissolves into the page. */ });
    };
    import('@/lib/opening-tunnel').then(({ playOpeningTunnel }) => {
      if (!disposed) stop = playOpeningTunnel(host, getStart, fallback);
    }).catch(fallback);
    return () => {
      disposed = true;
      stop?.();
    };
  }, []);

  return <div ref={ref} className="opening-tunnel" aria-hidden="true" />;
}

export function OpeningExperience({ children }: { children: ReactNode }) {
  const path = usePathname() || '/';
  const home = path === '/';
  const journal = path === '/blog';
  const { enabled } = useMotion();
  const [stage, setStage] = useState<OpeningStage>(() => home ? 'idle' : 'entered');
  const [hydrated, setHydrated] = useState(false);
  const [surfaced, setSurfaced] = useState(false);
  const active = home && stage !== 'entered';
  const music = useMusic(path.startsWith('/posts/'), active && hydrated);
  const flying = active && stage === 'tunnel';

  const enter = useCallback(() => {
    try { sessionStorage.setItem(openingSessionKey, '1'); } catch {}
    setStage(current => advanceOpening(current, 'enter'));
    requestAnimationFrame(() => document.getElementById('main')?.focus({ preventScroll: true }));
  }, []);
  useEffect(() => {
    if (!active || stage !== 'gather') return;
    void import('@/lib/ocean').catch(() => {});
    const release = window.setTimeout(() => setStage(current => advanceOpening(current, 'release')), gatherMs);
    return () => window.clearTimeout(release);
  }, [active, stage]);

  useEffect(() => {
    setHydrated(true);
    if ('openingSeen' in document.documentElement.dataset || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStage('entered');
    }
  }, []);

  useEffect(() => {
    if (!active || !hydrated) return;
    if (!enabled) {
      enter();
      return;
    }
    void prepareLandscape(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
    const root = document.documentElement;
    root.dataset.opening = 'active';
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') enter(); };
    window.addEventListener('keydown', escape);
    return () => {
      delete root.dataset.opening;
      window.removeEventListener('keydown', escape);
    };
  }, [active, enabled, enter, hydrated]);

  useEffect(() => {
    // The header stays mounted across routes. Replay its fade only on an actual dive.
    if (!home) setSurfaced(false);
    if (!flying) return;
    const duration = tunnelFlightDuration * 1000;
    const reveal = window.setTimeout(() => setSurfaced(true), duration - 440);
    const finish = window.setTimeout(enter, duration);
    return () => {
      window.clearTimeout(reveal);
      window.clearTimeout(finish);
    };
  }, [home, flying, enter]);

  return (
    <>
      <div className="site-page" style={landscapeStyle} data-wallpaper={home ? 'home' : 'reading'}
        data-room={path === '/about' || undefined}
        data-opening-page={active ? stage : undefined} data-surfaced={home && surfaced || undefined}
        inert={hydrated && active ? true : undefined}>
        <GreetingReady.Provider value={!active || surfaced}>{children}</GreetingReady.Provider>
        {(!active || surfaced) && (
          <LivingLandscape key={journal ? 'journal' : path === '/about' ? 'room' : 'ocean'}
            room={path === '/about'} journal={journal} />
        )}
        {!active && <MusicControl music={music} />}
      </div>
      {active && (
        <div className="opening-experience" role="dialog" aria-modal="true" aria-label="Enter Lucian’s Journal" data-stage={stage}
          style={{ animationDuration: tunnelFlightDuration + 's' }}>
          {hydrated && enabled && <OpeningTunnel stage={stage} />}
          {flying ? <span className="sr-only" role="status">Entering Lucian’s Journal</span> : (
            <button className="opening-start" type="button" disabled={stage !== 'idle'} onClick={() => {
              if (music.enabled) music.play();
              setStage(current => advanceOpening(current, 'press'));
            }}>
              <svg aria-hidden="true" viewBox="0 0 118 64" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.35">
                <g id="bentwood">
                  <path d="M19 59 17 36C16 24 4 7 22 5 38 3 39 15 36 31M22 34C22 26 13 11 24 10 33 9 34 17 32 32" />
                  <path d="M16 35Q27 31 47 33L46 36Q31 35 17 38M44 36 46 57M37 36 36 52M25 38 26 54M19 46 45 44" />
                </g>
                <use href="#bentwood" transform="translate(118 0) scale(-1 1)" />
              </svg>
              <span className="opening-title">Lucian’s Journal</span>
              <span className="opening-cue">DIVE IN</span>
            </button>
          )}
          {stage === 'idle' && (
            <button type="button" className="opening-skip opening-music" aria-pressed={music.enabled}
              aria-label="Play music on entry" onClick={() => music.setEnabled(!music.enabled)}>
              {music.enabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              Sound {music.enabled ? 'on' : 'off'}
            </button>
          )}
          <button type="button" className="opening-skip" onClick={() => {
            if (music.enabled) music.play();
            enter();
          }}>Skip intro</button>
        </div>
      )}
      {active && <noscript><style>{'.opening-experience{display:none}.site-page[data-opening-page]{display:flex}'}</style></noscript>}
    </>
  );
}
