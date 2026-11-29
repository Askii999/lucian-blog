'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLayoutEffect, useRef, type PointerEvent } from 'react';
import { useMotion } from './atmosphere';
import { GlassLens, type GlassLensGesture } from './vendor/liquid-glass/glass-lens';

const tabs = [
  { href: '/', label: 'Lucian' },
  { href: '/blog', label: 'Journal' },
  { href: '/explore', label: 'Explore' },
  { href: '/links', label: 'Friends' },
  { href: '/about', label: 'About' },
];

type TabBox = { href: string; x: number; width: number };
type Gesture = { id: number; start: number; border: number; selected: TabBox; boxes: TabBox[]; moved: boolean };

function measureTabs(nav: HTMLElement): TabBox[] {
  return Array.from(nav.querySelectorAll<HTMLAnchorElement>('[data-glass-option]'), link => ({
    href: link.getAttribute('href') ?? '',
    x: link.offsetLeft,
    width: link.offsetWidth,
  }));
}

export function HeaderNavigation({ path }: { path: string }) {
  const router = useRouter();
  const { enabled } = useMotion();
  const active = /^\/(blog|posts|archives|tags)(\/|$)/.test(path) ? '/blog' : path;
  const rail = useRef<HTMLElement>(null);
  const lens = useRef<HTMLSpanElement>(null);
  const glass = useRef<GlassLensGesture>(null);
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);

  function place(box: TabBox | undefined) {
    const pill = lens.current;
    if (!pill) return;
    pill.hidden = !box;
    if (!box) return;
    pill.style.width = box.width + 'px';
    pill.style.transform = `translate3d(${box.x}px,0,0)`;
  }

  useLayoutEffect(() => {
    const nav = rail.current;
    if (!nav) return;
    function sync() {
      if (gesture.current || !nav) return;
      place(measureTabs(nav).find(tab => tab.href === active));
      nav.dataset.lensReady = '';
    }
    sync();
    const resize = new ResizeObserver(sync);
    resize.observe(nav);
    return () => resize.disconnect();
  }, [active]);

  function start(event: PointerEvent<HTMLElement>) {
    suppressClick.current = false;
    if (event.button !== 0 || !event.isPrimary || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('[data-glass-option][aria-current]');
    if (!link) return;
    const boxes = measureTabs(event.currentTarget);
    const selected = boxes.find(box => box.href === active);
    if (!selected) return;
    gesture.current = { id: event.pointerId, start: event.clientX, border: event.currentTarget.clientLeft, selected, boxes, moved: false };
    try { link.setPointerCapture(event.pointerId); } catch {}
    glass.current?.begin();
  }

  function move(event: PointerEvent<HTMLElement>) {
    const drag = gesture.current;
    const pill = lens.current;
    if (!drag || drag.id !== event.pointerId || !pill) return;
    const dx = event.clientX - drag.start;
    if (!drag.moved) {
      if (Math.abs(dx) < 4) return;
      drag.moved = true;
      event.currentTarget.dataset.lensDragging = '';
    }
    const first = drag.boxes[0];
    const last = drag.boxes[drag.boxes.length - 1];
    const x = Math.max(first.x, Math.min(last.x + last.width - drag.selected.width, drag.selected.x + dx));
    pill.style.transform = `translate3d(${x}px,0,0)`;
    glass.current?.move(x + drag.selected.width / 2 + drag.border);
  }

  function end(event: PointerEvent<HTMLElement>, cancelled = false) {
    const drag = gesture.current;
    if (!drag || drag.id !== event.pointerId) return;
    gesture.current = null;
    glass.current?.end();
    delete event.currentTarget.dataset.lensDragging;
    suppressClick.current = drag.moved;
    if (!drag.moved) return;
    const center = drag.selected.x + drag.selected.width / 2 + event.clientX - drag.start;
    const closest = cancelled ? drag.selected : drag.boxes.reduce((best, box) =>
      Math.abs(center - box.x - box.width / 2) < Math.abs(center - best.x - best.width / 2) ? box : best, drag.selected);
    place(closest);
    if (closest.href !== active) router.push(closest.href);
  }

  return (
    <nav ref={rail} className="toolbar-navigation glass-tabs" aria-label="Main navigation" data-glass-host
      onPointerDown={start} onPointerMove={move} onPointerUp={end}
      onPointerCancel={event => end(event, true)} onLostPointerCapture={event => end(event, true)}
      onClickCapture={event => {
        if (!suppressClick.current || event.detail === 0) return;
        suppressClick.current = false;
        event.preventDefault();
        event.stopPropagation();
      }}>
      <GlassLens value={active} disabled={!enabled} gestureRef={glass} />
      <span ref={lens} className="toolbar-lens" aria-hidden="true" data-glass-skip hidden />
      {tabs.map(({ href, label }) => (
        <Link key={href} href={href} className="toolbar-tab" data-glass-option="" draggable={false}
          aria-current={href === active ? (href === path ? 'page' : 'location') : undefined}>
          {href === active && <span className="glass-selection" data-glass-highlight aria-hidden="true" />}
          <span className="segment-label">{label}</span>
        </Link>
      ))}
    </nav>
  );
}
