'use client';

import { useEffect, useRef } from 'react';
import { useMotion } from './atmosphere';

const glyphs = '.:+*#%@';

export function AsciiWake() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { enabled } = useMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const hero = canvas?.parentElement;
    const context = canvas?.getContext('2d');
    if (!canvas || !hero || !context) return;

    let width = 0;
    let height = 0;
    let frame = 0;
    let visible = true;
    let lastUpdate = 0;
    const origin = performance.now();
    let pointer = { x: 0, y: 0, time: 0 };
    const dark = () => document.documentElement.dataset.theme === 'dark';

    function draw(now: number) {
      frame = 0;
      if (!visible || document.hidden || !width || !height || !context) return;
      const elapsed = enabled ? Math.min((now - origin) / 1000, 3.2) : 3.2;
      const pointerAge = enabled ? (now - pointer.time) / 1000 : 100;
      if (now - lastUpdate < 32 && (elapsed < 3.2 || pointerAge < 1.2)) {
        queue();
        return;
      }
      lastUpdate = now;
      context.clearRect(0, 0, width, height);
      const step = width < 580 ? 12 : 13;
      const centerX = width * (width < 580 ? 0.74 : 0.78);
      const centerY = height * 0.53;
      const radius = Math.min(height * 0.47, width * 0.45);
      const color = dark() ? '159,193,255' : '34,91,189';
      context.font = '500 10px ui-monospace, monospace';
      context.textAlign = 'center';
      context.textBaseline = 'middle';

      for (let y = step; y < height; y += step) {
        for (let x = step; x < width; x += step) {
          const nx = (x - centerX) / radius;
          const ny = (y - centerY) / radius;
          const distance = Math.hypot(nx, ny);
          const angle = Math.atan2(ny, nx);
          const ripple = pointerAge < 1.2
            ? Math.sin(Math.hypot(x - pointer.x, y - pointer.y) / 22 - pointerAge * 11) *
              Math.max(0, 1 - Math.hypot(x - pointer.x, y - pointer.y) / 145) *
              Math.max(0, 1 - pointerAge / 1.2)
            : 0;
          const wave = Math.sin(angle * 2 + distance * 16 + elapsed * 1.25 + ripple * 2.6);
          const ribbon = Math.max(0, 1 - Math.abs(distance - (0.64 + Math.sin(angle * 3) * 0.19)) * 4.1);
          const spread = Math.max(0, 1 - distance * 0.66);
          const density = ribbon * (0.42 + 0.58 * (wave + 1) / 2) + spread * 0.13 + Math.abs(ripple) * 0.32;
          if (density < 0.13) continue;
          const reveal = enabled ? Math.min(1, elapsed * 1.6 - distance * 0.33) : 1;
          const opacity = density * Math.max(0, reveal) * (width < 580 && x < width * 0.55 ? 0.22 : 0.8);
          context.fillStyle = `rgba(${color},${opacity})`;
          context.fillText(glyphs[Math.min(glyphs.length - 1, Math.floor(density * glyphs.length))], x, y);
        }
      }
      if (elapsed < 3.2 || pointerAge < 1.2) queue();
    }

    function queue() {
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
    }

    const resize = new ResizeObserver(() => {
      width = hero.clientWidth;
      height = hero.clientHeight;
      const ratio = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      queue();
    });
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) queue();
    });
    const themeChanges = new MutationObserver(queue);
    function move(event: PointerEvent) {
      if (!enabled || event.pointerType === 'touch') return;
      const rect = hero!.getBoundingClientRect();
      pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top, time: performance.now() };
      queue();
    }
    resize.observe(hero);
    intersection.observe(hero);
    themeChanges.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    hero.addEventListener('pointermove', move);
    document.addEventListener('visibilitychange', queue);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
      themeChanges.disconnect();
      hero.removeEventListener('pointermove', move);
      document.removeEventListener('visibilitychange', queue);
    };
  }, [enabled]);

  return <canvas className="ascii-wake" aria-hidden="true" ref={canvasRef} />;
}
