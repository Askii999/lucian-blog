'use client';

import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { advanceOpening, tunnelFlightDuration, type OpeningStage, type TunnelPhase } from '@/lib/opening-tunnel-motion';
import { SlideConfirm } from './bencho/slide-confirm';
import { HeadingReady, useMotion } from './atmosphere';
import { StormLight } from './storm-light';

const sessionKey = 'lucian-opening-seen-v2';
const loadOpeningAction = () => import('./opening-action-button');
const OpeningActionButton = lazy(loadOpeningAction);

function OpeningTunnel({ phase, onComplete }: { phase: TunnelPhase; onComplete: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const currentPhase = useRef(phase);
  const watchdog = useRef(0);

  useEffect(() => {
    currentPhase.current = phase;
    if (phase !== 'tunnel') return;
    watchdog.current = window.setTimeout(onComplete, tunnelFlightDuration * 1000 + 3400);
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
      }).catch(() => {});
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
  const gate = useRef<HTMLDivElement>(null);
  const home = pathname === '/';
  const active = home && stage !== 'entered';

  const enter = useCallback(() => {
    try { sessionStorage.setItem(sessionKey, '1'); } catch {}
    setStage(current => advanceOpening(current, 'enter'));
    requestAnimationFrame(() => document.getElementById('main')?.focus({ preventScroll: true }));
  }, []);
  const launch = useCallback(() => setStage(current => advanceOpening(current, 'complete')), []);

  useEffect(() => {
    setHydrated(true);
    let seen = false;
    try {
      seen = sessionStorage.getItem(sessionKey) === '1' || localStorage.getItem('still-motion') === 'off';
    } catch {}
    if (seen || matchMedia('(prefers-reduced-motion: reduce)').matches) setStage('entered');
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
    if (active && hydrated && stage === 'preview') {
      gate.current?.querySelector<HTMLButtonElement>('.opening-begin')?.focus({ preventScroll: true });
    }
  }, [active, hydrated, stage]);

  return (
    <HeadingReady.Provider value={!active}>
      {home && <StormLight active={!active} />}
      <div className="site-page" data-wallpaper={home ? undefined : 'reading'} data-opening-page={active || undefined}
        inert={hydrated && active ? true : undefined}>
        {children}
      </div>
      {active && (
        <div className="opening-experience" ref={gate} role="dialog" aria-modal="true" aria-label="Enter Lucian’s Blog" data-stage={stage}>
          {stage !== 'confirm' && <OpeningTunnel phase={stage} onComplete={launch} />}
          {stage === 'confirm' && <SlideConfirm label="Slide to explore" onConfirm={() => setStage(current => advanceOpening(current, 'confirm'))} />}
          {stage === 'preview' && (
            <button type="button" className="opening-begin" onClick={() => {
              void loadOpeningAction().catch(() => {});
              setStage(current => advanceOpening(current, 'begin'));
            }}>
              <span>Click or tap to begin</span>
            </button>
          )}
          {stage === 'tunnel' && <span className="sr-only" role="status">Travelling through the tunnel</span>}
          {stage === 'launch' && <Suspense fallback={null}><OpeningActionButton onEnter={enter} /></Suspense>}
          <button type="button" className="opening-skip" onClick={enter}>Skip intro</button>
        </div>
      )}
      {active && <noscript><style>{'.opening-experience{display:none}.site-page[data-opening-page]{visibility:visible}'}</style></noscript>}
    </HeadingReady.Provider>
  );
}
