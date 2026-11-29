'use client';

import { useEffect } from 'react';

const follow = 0.14;
const ringRadius = 18;
const dotRadius = 3;
const hoverScale = 1.9;

function mountCursor() {
  const root = document.documentElement;
  const layer = document.createElement('div');
  layer.className = 'dot-ring-cursor';
  layer.setAttribute('aria-hidden', 'true');
  layer.setAttribute('data-glass-skip', '');
  layer.hidden = true;

  const ring = document.createElement('div');
  ring.className = 'dot-ring-cursor-ring';
  const dot = document.createElement('div');
  dot.className = 'dot-ring-cursor-dot';
  layer.append(ring, dot);
  document.body.append(layer);

  let x = 0;
  let y = 0;
  let rx = 0;
  let ry = 0;
  let scale = 1;
  let interactive = false;
  let tracking = false;
  let frame = 0;

  function hide() {
    tracking = false;
    interactive = false;
    cancelAnimationFrame(frame);
    frame = 0;
    layer.hidden = true;
    root.removeAttribute('data-dot-ring-active');
  }

  function draw() {
    frame = 0;
    const targetScale = interactive ? hoverScale : 1;
    rx += (x - rx) * follow;
    ry += (y - ry) * follow;
    scale += (targetScale - scale) * 0.22;
    const settled = Math.abs(x - rx) + Math.abs(y - ry) < 0.05 && Math.abs(targetScale - scale) < 0.005;
    if (settled) {
      rx = x;
      ry = y;
      scale = targetScale;
    }
    ring.style.transform = `translate3d(${rx - ringRadius}px,${ry - ringRadius}px,0) scale(${scale})`;
    dot.style.transform = `translate3d(${x - dotRadius}px,${y - dotRadius}px,0)`;
    if (layer.hidden) {
      layer.hidden = false;
      root.setAttribute('data-dot-ring-active', '');
    }
    if (!settled) frame = requestAnimationFrame(draw);
  }

  function move(event: PointerEvent) {
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    if (event.pointerType === 'touch' || !hit || hit instanceof HTMLIFrameElement || document.hidden) {
      hide();
      return;
    }
    x = event.clientX;
    y = event.clientY;
    interactive = !!hit.closest('a, button, input');
    if (!tracking) {
      tracking = true;
      rx = x;
      ry = y;
      scale = 1;
    }
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function leave(event: PointerEvent) {
    if (!event.relatedTarget || event.relatedTarget instanceof HTMLIFrameElement) hide();
  }

  function touch(event: PointerEvent) {
    if (event.pointerType === 'touch') hide();
  }

  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('pointerout', leave);
  window.addEventListener('pointerdown', touch, { passive: true });
  window.addEventListener('pointercancel', hide);
  window.addEventListener('blur', hide);
  root.addEventListener('pointerleave', hide);
  document.addEventListener('visibilitychange', hide);

  return () => {
    hide();
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerout', leave);
    window.removeEventListener('pointerdown', touch);
    window.removeEventListener('pointercancel', hide);
    window.removeEventListener('blur', hide);
    root.removeEventListener('pointerleave', hide);
    document.removeEventListener('visibilitychange', hide);
    layer.remove();
  };
}

export function DotRingCursor() {
  useEffect(() => {
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let dispose: (() => void) | undefined;

    function sync() {
      if (finePointer.matches && !reducedMotion.matches) {
        dispose ??= mountCursor();
      } else {
        dispose?.();
        dispose = undefined;
      }
    }

    finePointer.addEventListener('change', sync);
    reducedMotion.addEventListener('change', sync);
    sync();
    return () => {
      finePointer.removeEventListener('change', sync);
      reducedMotion.removeEventListener('change', sync);
      dispose?.();
    };
  }, []);

  return null;
}
