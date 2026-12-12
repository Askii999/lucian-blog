'use client';

import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { advanceOpening, tunnelFlightDuration, tunnelPreviewMs, type OpeningStage, type TunnelPhase } from '@/lib/opening-tunnel-motion';
import { openingSessionKey } from '@/lib/theme-bootstrap';
import { SlideConfirm } from './bencho/slide-confirm';
import { HeadingReady, useMotion } from './atmosphere';
import { landscapeStyle, prepareLandscape } from '@/lib/landscape';

const loadOpeningAction = () => import('./opening-action-button').catch(() => ({
  default: ({ onEnter }: { onEnter: () => void }) => (
    <button type="button" className="glass-control" autoFocus onClick={onEnter}>get started</button>
  ),
}));
const OpeningActionButton = lazy(loadOpeningAction);
const LivingLandscape = lazy(() => import('./living-landscape').catch(() => ({ default: () => null })));

function OpeningTunnel({ phase, onComplete }: { phase: TunnelPhase; onComplete: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const currentPhase = useRef(phase);
  const watchdog = useRef(0);

  useEffect(() => {
    currentPhase.current = phase;
    if (phase !== 'tunnel') return;
    watchdog.current = window.setTimeout(onComplete, tunnelFlightDuration * 1000 + 1800);
    return () => window.clearTimeout(watchdog.current);
  }, [phase, onComplete]);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    let disposed = false;
    let fallbackStarted = false;
    let stop: (() => void) | undefined;
    const finish = () => {
      window.clearTimeout(watchdog.current);
      onComplete();
    };
    const getPhase = () => currentPhase.current;
    const fallback = () => {
      if (disposed || fallbackStarted) return;
      fallbackStarted = true;
      stop?.();
      stop = undefined;
      import('@/lib/opening-tunnel-canvas').then(({ playCanvasTunnel }) => {
        if (!disposed) stop = playCanvasTunnel(host, getPhase, finish);
      }).catch(() => { if (!disposed && currentPhase.current === 'tunnel') finish(); });
    };
    import('@/lib/opening-tunnel').then(({ playOpeningTunnel }) => {
      if (!disposed) stop = playOpeningTunnel(host, getPhase, finish, fallback);
    }).catch(fallback);
    return () => {
      disposed = true;
      stop?.();
    };
  }, [onComplete]);

  return <div ref={ref} className="opening-tunnel" aria-hidden="true" />;
}

export function OpeningExperience({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { enabled } = useMotion();
  const [stage, setStage] = useState<OpeningStage>(() => pathname === '/' ? 'confirm' : 'entered');
  const [hydrated, setHydrated] = useState(false);
  const home = pathname === '/';
  const active = home && stage !== 'entered';

  const enter = useCallback(() => {
    try { sessionStorage.setItem(openingSessionKey, '1'); } catch {}
    setStage(current => advanceOpening(current, 'enter'));
    requestAnimationFrame(() => document.getElementById('main')?.focus({ preventScroll: true }));
  }, []);
  const launch = useCallback(() => setStage(current => advanceOpening(current, 'complete')), []);

  useEffect(() => {
    setHydrated(true);
    if ('openingSeen' in document.documentElement.dataset || matchMedia('(prefers-reduced-motion: reduce)').matches) setStage('entered');
  }, []);

  useEffect(() => {
    if (!active || !hydrated) return;
    if (!enabled) {
      enter();
      return;
    }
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
    if (!active || stage !== 'preview') return;
    void loadOpeningAction();
    void prepareLandscape(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
    const timer = window.setTimeout(() => setStage(current => advanceOpening(current, 'begin')), tunnelPreviewMs);
    return () => window.clearTimeout(timer);
  }, [active, stage]);

  return (
    <HeadingReady.Provider value={!active}>
      <div className="site-page" style={landscapeStyle} data-wallpaper={home ? 'home' : 'reading'} data-opening-page={active || undefined}
        inert={hydrated && active ? true : undefined}>
        {children}
        {hydrated && home && enabled && !active && (
          <Suspense fallback={null}><LivingLandscape /></Suspense>
        )}
      </div>
      {active && (
        <div className="opening-experience" role="dialog" aria-modal="true" aria-label="Enter Lucian’s Blog" data-stage={stage}>
          {hydrated && enabled && <OpeningTunnel phase={stage === 'confirm' ? 'preview' : stage} onComplete={launch} />}
          {stage === 'confirm' && <SlideConfirm label="Slide to explore" onConfirm={() => setStage(current => advanceOpening(current, 'confirm'))} />}
          {stage === 'tunnel' && <span className="sr-only" role="status">Travelling through the tunnel</span>}
          {stage === 'launch' && <Suspense fallback={null}><OpeningActionButton onEnter={enter} /></Suspense>}
          <button type="button" className="opening-skip" onClick={enter}>Skip intro</button>
        </div>
      )}
      {active && <noscript><style>{'.opening-experience{display:none}.site-page[data-opening-page]{display:flex}'}</style></noscript>}
    </HeadingReady.Provider>
  );
}
