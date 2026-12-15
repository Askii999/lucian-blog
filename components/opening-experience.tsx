'use client';

import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { advanceOpening, tunnelFlightDuration, type OpeningStage } from '@/lib/opening-tunnel-motion';
import { openingSessionKey } from '@/lib/theme-bootstrap';
import { HeadingReady, useMotion } from './atmosphere';
import { landscapeStyle, prepareLandscape } from '@/lib/landscape';
import OpeningActionButton from './opening-action-button';

const LivingLandscape = lazy(() => import('./living-landscape').catch(() => ({ default: () => null })));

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
  const home = usePathname() === '/';
  const { enabled } = useMotion();
  const [stage, setStage] = useState<OpeningStage>(() => home ? 'idle' : 'entered');
  const [hydrated, setHydrated] = useState(false);
  const [surfaced, setSurfaced] = useState(false);
  const active = home && stage !== 'entered';
  const flying = active && stage === 'tunnel';

  const enter = useCallback(() => {
    try { sessionStorage.setItem(openingSessionKey, '1'); } catch {}
    setStage(current => advanceOpening(current, 'enter'));
    requestAnimationFrame(() => document.getElementById('main')?.focus({ preventScroll: true }));
  }, []);
  const release = useCallback(() => setStage(current => advanceOpening(current, 'release')), []);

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
    if (!flying) return;
    const duration = tunnelFlightDuration * 1000;
    const reveal = window.setTimeout(() => setSurfaced(true), duration - 440);
    const finish = window.setTimeout(enter, duration);
    return () => {
      window.clearTimeout(reveal);
      window.clearTimeout(finish);
    };
  }, [flying, enter]);

  return (
    <HeadingReady.Provider value={!active || surfaced}>
      <div className="site-page" style={landscapeStyle} data-wallpaper={home ? 'home' : 'reading'}
        data-opening-page={active ? stage : undefined} data-surfaced={home && surfaced || undefined}
        inert={hydrated && active ? true : undefined}>
        {children}
        {hydrated && home && enabled && (!active || surfaced) && (
          <Suspense fallback={null}><LivingLandscape /></Suspense>
        )}
      </div>
      {active && (
        <div className="opening-experience" role="dialog" aria-modal="true" aria-label="Enter Lucian’s Blog" data-stage={stage}
          style={{ animationDuration: tunnelFlightDuration + 's' }}>
          {hydrated && enabled && <OpeningTunnel stage={stage} />}
          {flying ? <span className="sr-only" role="status">Entering Lucian’s Blog</span> : (
            <OpeningActionButton onPress={() => setStage(current => advanceOpening(current, 'press'))} onRelease={release} />
          )}
          <button type="button" className="opening-skip" onClick={enter}>Skip intro</button>
        </div>
      )}
      {active && <noscript><style>{'.opening-experience{display:none}.site-page[data-opening-page]{display:flex}'}</style></noscript>}
    </HeadingReady.Provider>
  );
}
