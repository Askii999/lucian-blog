'use client';

// Adapted from Liquid Glass UI's GlassTabBar (MIT). Keep real links as the
// navigation surface, including the browser's modifier keys and context menu.
import { useLayoutEffect, useRef } from 'react';
import { drawDom } from './vendor/liquid-glass/dom-snapshot';
import { getGlassEngine, type GlassView } from './vendor/liquid-glass/engine';
import { paintOptions } from './vendor/liquid-glass/glass-lens';
import { createTabBarMotion, TAB_BAR, type TabBarFrame } from './vendor/liquid-glass/glass-tab-bar-motion';

const pad = 20;
const inset = 4; // Matches the navigation track's p-1.

export function NavigationLens({ value, disabled }: { value: string; disabled: boolean }) {
  const lensRef = useRef<HTMLCanvasElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const sync = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    const canvas = lensRef.current;
    const pill = pillRef.current;
    const bar = canvas?.parentElement;
    if (!bar || !canvas || !pill || disabled) return;
    const links = [...bar.querySelectorAll<HTMLAnchorElement>('a[data-glass-option]')];
    const current = () => links.findIndex(link => link.hasAttribute('aria-current'));
    const measure = () => ({
      w: bar.offsetWidth, h: bar.offsetHeight,
      slots: links.map(link => ({ x: link.offsetLeft + link.offsetWidth / 2, w: link.offsetWidth })),
    });
    let bounds = measure();
    const motion = createTabBarMotion(bounds, Math.max(0, current()));
    const ctx = canvas.getContext('2d');
    const engine = ctx && getGlassEngine();
    // Keep the moving DOM highlight until a real lens frame has been drawn.
    let glass = false;
    let frame: TabBarFrame | null = null;
    let stale = true;
    let stopDriving: (() => void) | undefined;
    let pointed: HTMLAnchorElement | undefined;

    function accent(link?: HTMLAnchorElement) {
      if (pointed === link) return;
      pointed?.removeAttribute('data-glass-pointed');
      pointed = link;
      link?.setAttribute('data-glass-pointed', '');
    }

    const reset = () => {
      frame = null;
      stopDriving?.();
      stopDriving = undefined;
      bar.style.scale = bar.style.translate = '';
      delete bar.dataset.glassMoving;
      accent();
      canvas.style.opacity = '0';
    };
    const height = (f: TabBarFrame) => (bounds.h - 2 * inset + f.lens.grow * 0.7) * f.lens.sy;
    const step = (dt: number) => {
      const f = motion.step(dt);
      if (!f.moving) {
        reset();
        return false;
      }
      frame = f;
      const { lens, up } = f;
      const h = height(f);
      bar.style.translate = `${f.bar.x.toFixed(2)}px ${f.bar.y.toFixed(2)}px`;
      bar.style.scale = `${f.bar.sx.toFixed(5)} ${f.bar.sy.toFixed(5)}`;
      if (!('glassMoving' in bar.dataset)) bar.dataset.glassMoving = '';
      pill.style.left = (lens.x - lens.w / 2).toFixed(2) + 'px';
      pill.style.top = ((bounds.h - h) / 2).toFixed(2) + 'px';
      pill.style.width = lens.w.toFixed(2) + 'px';
      pill.style.height = h.toFixed(2) + 'px';
      pill.style.opacity = glass ? (1 - up).toFixed(3) : '1';
      canvas.style.opacity = glass ? Math.min(1, up / 0.25).toFixed(3) : '0';
      // Once lifted, the GPU draws the accent only inside the moving lens.
      accent(glass && up >= 0.25 ? undefined : links[bounds.slots.findIndex(s => Math.abs(lens.x - s.x) <= s.w / 2)]);
      return true;
    };
    const run = () => {
      if (stopDriving) return;
      if (engine) {
        stopDriving = engine.drive(step);
        return;
      }
      // Without WebGL, the same springs still drive the translucent DOM pill.
      let last = performance.now();
      let raf = requestAnimationFrame(function tick(now) {
        const moving = step(Math.min(1 / 30, (now - last) / 1000));
        last = now;
        if (moving) raf = requestAnimationFrame(tick);
      });
      stopDriving = () => cancelAnimationFrame(raf);
    };

    const invalidate = () => {
      stale = true;
      if (frame && view) {
        view.repaint = true;
        engine?.wake();
      }
    };
    // Cache the two layers for the gesture. A new page or theme can arrive
    // while the spring is in flight, so take both colours from the same frame.
    const paint = (back: CanvasRenderingContext2D, front: CanvasRenderingContext2D) => {
      if (!stale) return false;
      stale = false;
      const { scale, translate } = bar.style;
      bar.style.scale = bar.style.translate = '';
      const box = bar.getBoundingClientRect();
      const left = box.left - pad;
      const top = box.top - pad;
      drawDom(back, document.body, {
        origin: { left, top },
        region: { left, top, right: box.right + pad, bottom: box.bottom + pad },
        skip: el => el.parentElement === bar || el.hasAttribute('data-glass-skip'),
        onStale: invalidate,
      });
      front.translate(pad, pad);
      const blue = getComputedStyle(pill).color;
      paintOptions(null, front, bar, blue, () => blue, invalidate);
      bar.style.scale = scale;
      bar.style.translate = translate;
    };
    const view: GlassView | null = ctx && engine && {
      canvas, ctx, dirty: false, visible: true,
      step: () => !!frame,
      lens: refresh => {
        if (!frame || frame.up < 0.002) return null;
        if (refresh) stale = true;
        const { lens, up, size } = frame;
        const { w, h } = bounds;
        const box = bar.getBoundingClientRect();
        return {
          left: -pad, top: -pad, width: w + pad * 2, height: h + pad * 2,
          unit: (h - inset * 2) / 80,
          cx: pad + lens.x, cy: pad + h / 2, hx: lens.w / 2, hy: height(frame) / 2,
          radius: 999, bodyX: 0, bevel: 56, shadow: 0.12, shadowSoftness: 30,
          shadowOffset: 19, strength: up, color: [0, 0, 0], surface: [0.05, 0.16, 0.26], edgeClear: 0,
          refraction: {
            paint, tab: { lift: up, size }, magnify: TAB_BAR.magnify * size,
            refract: 0, dispersion: 0, blurCenter: 0, blurEdge: 0, frost: 0,
          },
          cursorLight: true,
          screenX: box.left + lens.x * frame.bar.sx, screenY: box.top + box.height / 2,
        };
      },
      drawn: () => { glass = true; },
      lost: () => { glass = false; canvas.style.opacity = '0'; },
    };
    if (view) engine?.add(view);

    const layout = () => {
      bounds = measure();
      motion.layout(bounds);
      if (!stopDriving) motion.rest(Math.max(0, current()));
      invalidate();
    };
    sync.current = () => {
      invalidate();
      const i = current();
      if (i < 0 || motion.held || i === motion.selected) return;
      if (!stopDriving) {
        bounds = measure();
        motion.layout(bounds);
        motion.rest(motion.selected);
      }
      motion.select(i);
      run();
    };

    let finger = -1;
    let rest = { left: 0, top: 0, sx: 1, sy: 1 };
    let startX = 0;
    let dragged = false;
    let suppressClick = false;
    const point = (event: PointerEvent) => ({
      x: (event.clientX - rest.left) * rest.sx,
      y: (event.clientY - rest.top) * rest.sy,
    });
    const move = (event: PointerEvent) => {
      if (event.pointerId !== finger) return;
      dragged ||= Math.abs(event.clientX - startX) > 4;
      if (dragged) motion.move(point(event));
    };
    const release = () => {
      finger = -1;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('blur', cancel);
    };
    const cancel = (event: Event) => {
      if (event instanceof PointerEvent && event.pointerId !== finger) return;
      release();
      motion.release(false);
      motion.select(Math.max(0, current()));
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId !== finger) return;
      move(event);
      release();
      const p = point(event);
      const inside = p.y >= -12 && p.y < bounds.h + 12 && p.x >= -12 && p.x < bounds.w + 12;
      const chosen = motion.release(inside);
      // A tap keeps its native click. For a drag the browser may retarget the
      // click to the starting link (touch capture) or the nav itself (mouse).
      suppressClick = dragged || !inside;
      if (dragged && inside) {
        links[chosen].focus({ preventScroll: true });
        links[chosen].click();
      }
    };
    const down = (event: PointerEvent) => {
      if (finger !== -1 || !event.isPrimary) return;
      suppressClick = false;
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element && event.target.closest('a[data-glass-option]'))) return;
      layout();
      const box = bar.getBoundingClientRect();
      // Freeze the coordinate system for this gesture, even if the previous
      // press is still springing back under the pointer.
      rest = { left: box.left, top: box.top, sx: bounds.w / box.width, sy: bounds.h / box.height };
      if (!motion.press(point(event))) return;
      finger = event.pointerId;
      startX = event.clientX;
      dragged = false;
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', cancel);
      window.addEventListener('blur', cancel);
      run();
    };
    const click = (event: MouseEvent) => {
      if (!suppressClick || !event.detail) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    };
    const resize = new ResizeObserver(layout);
    resize.observe(bar);
    bar.addEventListener('pointerdown', down);
    bar.addEventListener('click', click, true);
    return () => {
      sync.current = null;
      resize.disconnect();
      bar.removeEventListener('pointerdown', down);
      bar.removeEventListener('click', click, true);
      release();
      reset();
      if (view) engine?.remove(view);
    };
  }, [disabled]);

  useLayoutEffect(() => { sync.current?.(); }, [value]);
  return (
    <>
      <span aria-hidden data-glass-highlight="" ref={pillRef} />
      <canvas aria-hidden ref={lensRef} style={{ position: 'absolute', zIndex: 1, pointerEvents: 'none', maxWidth: 'none', width: 0, height: 0 }} />
    </>
  );
}
