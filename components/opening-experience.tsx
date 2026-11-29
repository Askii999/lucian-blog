'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { trackTunnelPointer, tunnelFlight, tunnelFlightDuration, tunnelFov, type TunnelPhase } from '@/lib/opening-tunnel-motion';
import { SlideConfirm } from './bencho/slide-confirm';
import { Slingshot } from './bencho/slingshot';
import { HeadingReady } from './blur-heading';
import { useMotion } from './atmosphere';
import { StormLight } from './storm-light';

const sessionKey = 'lucian-opening-seen-v2';
type Stage = 'confirm' | TunnelPhase | 'entered';

function OpeningTunnel({ phase, onComplete }: { phase: TunnelPhase; onComplete: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const currentPhase = useRef(phase);
  const watchdog = useRef(0);

  useEffect(() => {
    currentPhase.current = phase;
    if (phase !== 'tunnel') return;
    watchdog.current = window.setTimeout(onComplete, 8000);
    return () => window.clearTimeout(watchdog.current);
  }, [phase, onComplete]);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    let disposed = false;
    let stop: (() => void) | undefined;
    const finish = () => {
      window.clearTimeout(watchdog.current);
      onComplete();
    };
    const getPhase = () => currentPhase.current;
    const fallback = () => {
      if (disposed) return;
      stop?.();
      stop = playCanvasTunnel(host, getPhase, finish);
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

// A low-cost perspective tunnel for browsers without a WebGL context.
function playCanvasTunnel(host: HTMLDivElement, getPhase: () => TunnelPhase, done: () => void) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;
  host.replaceChildren(canvas);
  const stars = Array.from({ length: 2200 }, () => [Math.random() * Math.PI * 2, Math.random(), 0.72 + Math.random() * 0.4]);
  let last = performance.now();
  let sceneTime = 0;
  let flightTime = getPhase() === 'launch' ? tunnelFlightDuration : 0;
  let raf = 0;
  let cursorX = 0;
  let cursorY = 0;
  let cursorActivity = 0;
  const { pointer, dispose: stopTracking } = trackTunnelPointer(host);

  function draw(now: number) {
    raf = requestAnimationFrame(draw);
    const phase = getPhase();
    const flying = phase === 'tunnel' && flightTime < tunnelFlightDuration;
    if (!flying && now - last < 32) return;
    const dt = Math.min(0.12, (now - last) / 1000);
    last = now;
    if (flying) flightTime = Math.min(tunnelFlightDuration, flightTime + dt);
    else if (phase === 'launch') flightTime = tunnelFlightDuration;
    sceneTime += dt * (flying ? 1 : 0.42);
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5_500_000 / (width * height)));
    const pixelsWide = Math.max(1, Math.floor(width * ratio));
    const pixelsHigh = Math.max(1, Math.floor(height * ratio));
    if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
    if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
    const { opening, depth } = tunnelFlight(flightTime, width / height);
    const focalPixels = height / (2 * Math.tan(tunnelFov * Math.PI / 360));
    const follow = 1 - 0.86 ** (dt * 60);
    const steer = 1 - 0.65 * opening;
    cursorX += (pointer.x - cursorX) * follow;
    cursorY += (pointer.y - cursorY) * follow;
    cursorActivity += ((pointer.active ? steer : 0) - cursorActivity) * follow;
    const centerX = width / 2 - cursorX * height * 0.045 * steer;
    const centerY = height / 2 + cursorY * height * 0.045 * steer;
    const pointerX = (cursorX + 1) * width / 2;
    const pointerY = (1 - cursorY) * height / 2;
    const paint = ctx!;
    paint.setTransform(ratio, 0, 0, ratio, 0, 0);
    paint.fillStyle = '#09051f';
    paint.fillRect(0, 0, width, height);
    for (const [angle, seed, variance] of stars) {
      const turn = angle + sceneTime * 0.27 + seed * 2.8 + opening * 1.5;
      const z = ((seed - opening * 1.7) % 1 + 1) % 1;
      const distance = 1.4 + z * (depth - 1.4);
      const radius = focalPixels * (1.95 + (variance - 0.92) * 0.7 + 0.07 * Math.sin(sceneTime + angle * 4)) / distance;
      let x = centerX + Math.cos(turn) * radius;
      let y = centerY + Math.sin(turn) * radius;
      if (cursorActivity > 0.001) {
        const dx = x - pointerX;
        const dy = y - pointerY;
        const offset = Math.hypot(dx, dy);
        const falloff = Math.max(0, 1 - offset / (height * 0.17));
        const push = height * 0.065 * cursorActivity * falloff ** 2 / Math.max(offset, 1);
        x += dx * push;
        y += dy * push;
      }
      paint.globalAlpha = Math.min(1, sceneTime * 6) * (0.28 + 0.72 * Math.sin(Math.PI * z));
      paint.fillStyle = variance > 0.91 ? '#2bf0ff' : '#7a3cff';
      paint.beginPath();
      paint.arc(x, y, Math.max(0.38, Math.min(2.25, focalPixels * 0.006 / distance)), 0, 2 * Math.PI);
      paint.fill();
    }
    paint.globalAlpha = 1;
    if (flying && flightTime === tunnelFlightDuration) done();
  }

  raf = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(raf);
    stopTracking();
    canvas.remove();
  };
}

export function OpeningExperience({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { enabled } = useMotion();
  const [stage, setStage] = useState<Stage>(() => pathname === '/' ? 'confirm' : 'entered');
  const [hydrated, setHydrated] = useState(false);
  const gate = useRef<HTMLDivElement>(null);
  const active = pathname === '/' && stage !== 'entered';

  const enter = useCallback(() => {
    try { sessionStorage.setItem(sessionKey, '1'); } catch {}
    setStage('entered');
    requestAnimationFrame(() => document.getElementById('main')?.focus({ preventScroll: true }));
  }, []);
  const launch = useCallback(() => setStage(current => current === 'tunnel' ? 'launch' : current), []);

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
    if (!active || !hydrated) return;
    const target = stage === 'preview' ? '.opening-begin' : stage === 'launch' ? '.sls-ball' : null;
    if (target) gate.current?.querySelector<HTMLButtonElement>(target)?.focus({ preventScroll: true });
  }, [active, hydrated, stage]);

  return (
    <HeadingReady.Provider value={!active}>
      <StormLight active={!active} />
      <div className="site-page" data-opening-page={active || undefined} inert={hydrated && active ? true : undefined}>
        {children}
      </div>
      {active && (
        <div className="opening-experience" ref={gate} role="dialog" aria-modal="true" aria-label="Enter Lucian’s Blog" data-stage={stage}>
          {stage !== 'confirm' && <OpeningTunnel phase={stage} onComplete={launch} />}
          {stage === 'confirm' && <SlideConfirm label="Slide to explore" onConfirm={() => setStage('preview')} />}
          {stage === 'preview' && (
            <button type="button" className="opening-begin" onClick={() => setStage('tunnel')}>
              <span>Click or tap to begin</span>
            </button>
          )}
          {stage === 'tunnel' && <span className="sr-only" role="status">Travelling through the tunnel</span>}
          {stage === 'launch' && <div className="opening-launch"><Slingshot onSettled={enter} /></div>}
          <button type="button" className="opening-skip" onClick={enter}>Skip intro</button>
        </div>
      )}
      {active && <noscript><style>{'.opening-experience{display:none}.site-page[data-opening-page]{visibility:visible}'}</style></noscript>}
    </HeadingReady.Provider>
  );
}
