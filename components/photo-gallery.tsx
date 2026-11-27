'use client';

import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Move, X } from 'lucide-react';
import { explorePhotos } from '@/lib/explore-photos';
import { useLanguage } from './language';
import { GlassButton } from './glass-controls';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';
import { useMotion } from './atmosphere';
import { GlassLayer } from './vendor/liquid-glass/glass-layer';

const startingPosition = { x: 66, y: 42 };
const optics = { refraction: 1.28, magnify: 0.12, dispersion: 0.12, borderAlpha: 0.55 };
const photoPath = (file: string) => '/images/explore/' + file;
const keepInside = (value: number) => Math.max(16, Math.min(84, value));

export function PhotoGallery() {
  const { language } = useLanguage();
  const { enabled } = useMotion();
  const en = language === 'en';
  const [current, setCurrent] = useState(0);
  const [full, setFull] = useState(false);
  const [lens, setLens] = useState(startingPosition);
  const [dragging, setDragging] = useState(false);
  const lensPointer = useRef<number | null>(null);
  const swipeStart = useRef<{ id: number; x: number; y: number } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const expand = useRef<HTMLButtonElement>(null);
  const photo = explorePhotos[current];
  const title = en ? photo.en : photo.zh;
  const name = en ? 'Photo carousel' : '照片轮播';
  const previous = en ? 'Previous photograph' : '上一张照片';
  const next = en ? 'Next photograph' : '下一张照片';

  function move(step: number) {
    setCurrent(index => (index + step + explorePhotos.length) % explorePhotos.length);
  }

  function keys(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    event.stopPropagation();
    move(event.key === 'ArrowRight' ? 1 : -1);
  }

  function followPointer(event: PointerEvent<HTMLButtonElement>) {
    const bounds = stage.current?.getBoundingClientRect();
    if (!bounds) return;
    setLens({
      x: keepInside((event.clientX - bounds.left) / bounds.width * 100),
      y: keepInside((event.clientY - bounds.top) / bounds.height * 100),
    });
  }

  function stopLens(event: PointerEvent<HTMLButtonElement>) {
    if (lensPointer.current !== event.pointerId) return;
    lensPointer.current = null;
    setDragging(false);
  }

  function moveLensWithKeys(event: KeyboardEvent<HTMLButtonElement>) {
    const offsets: Record<string, [number, number]> = {
      ArrowUp: [0, -5], ArrowDown: [0, 5], ArrowLeft: [-5, 0], ArrowRight: [5, 0],
    };
    if (!offsets[event.key] && event.key !== 'Home') return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Home') {
      setLens(startingPosition);
    } else {
      const [dx, dy] = offsets[event.key];
      setLens(position => ({ x: keepInside(position.x + dx), y: keepInside(position.y + dy) }));
    }
  }

  return (
    <section className="gallery-shell" aria-label={name} aria-roledescription={en ? 'carousel' : '轮播'} onKeyDown={keys}>
      <figure className="gallery-figure">
        <div className="gallery-stage photo-surface" ref={stage} data-photo-backdrop
          style={{ '--lens-x': lens.x + '%', '--lens-y': lens.y + '%' } as React.CSSProperties}
          onPointerDown={event => {
            if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return;
            swipeStart.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerUp={event => {
            const start = swipeStart.current;
            if (!start || start.id !== event.pointerId) return;
            swipeStart.current = null;
            const dx = event.clientX - start.x;
            const dy = event.clientY - start.y;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.35) move(dx < 0 ? 1 : -1);
          }}
          onPointerCancel={() => { swipeStart.current = null; }}
          onLostPointerCapture={() => { swipeStart.current = null; }}>
          <img className="gallery-image" key={photo.id} src={photoPath(photo.file)} draggable={false}
            alt={en ? photo.altEn : photo.alt} width={photo.width} height={photo.height} />
          <div className="gallery-optical-copy" aria-hidden="true" data-glass-skip>
            <img src={photoPath(photo.file)} alt="" draggable={false} />
          </div>
          <button data-glass-host className="photo-lens" type="button" data-dragging={dragging}
            aria-label={en ? 'Photo lens, drag or use arrows to move' : '照片玻片，拖动或按方向键移动'}
            onKeyDown={moveLensWithKeys}
            onPointerDown={event => {
              if (event.button !== 0 || lensPointer.current !== null) return;
              lensPointer.current = event.pointerId;
              event.currentTarget.setPointerCapture(event.pointerId);
              setDragging(true);
            }}
            onPointerMove={event => { if (lensPointer.current === event.pointerId) followPointer(event); }}
            onPointerUp={stopLens} onPointerCancel={stopLens} onLostPointerCapture={stopLens}>
            <GlassLayer material="clear" tint={0.02} backdrop="[data-photo-backdrop]" optics={optics}
              pull={false} swell={false} live disabled={!enabled} />
            <Move size={18} aria-hidden="true" />
          </button>
          <div className="gallery-actions">
            <GlassButton ref={expand} className="glass-icon" aria-haspopup="dialog" aria-expanded={full}
              aria-label={en ? 'Open full image' : '打开大图'} onClick={() => setFull(true)}><Maximize2 size={18} /></GlassButton>
          </div>
        </div>
        <figcaption className="gallery-caption" aria-live="polite">
          <div><strong>{title}</strong><a href={photo.url} target="_blank" rel="noopener noreferrer">{photo.credit}</a></div>
          <div className="gallery-navigation">
            <span className="gallery-count">{current + 1} / {explorePhotos.length}</span>
            <GlassButton className="glass-icon" aria-label={previous} onClick={() => move(-1)}><ChevronLeft size={20} /></GlassButton>
            <GlassButton className="glass-icon" aria-label={next} onClick={() => move(1)}><ChevronRight size={20} /></GlassButton>
          </div>
        </figcaption>
      </figure>
      <div className="gallery-thumbs" aria-label={en ? 'Choose a photograph' : '选择照片'}>
        {explorePhotos.map((item, index) => (
          <button type="button" key={item.id} className="glass-control gallery-thumb" aria-current={index === current ? 'true' : undefined}
            aria-label={en ? item.en : item.zh} onClick={() => setCurrent(index)}>
            <img src={photoPath(item.file)} alt="" width={72} height={52} loading="lazy" />
          </button>
        ))}
      </div>

      <Dialog open={full} onOpenChange={setFull}>
        <DialogContent className="glass-window photo-window" finalFocus={expand} onKeyDown={keys} showCloseButton={false}>
          <div className="window-bar">
            <DialogTitle>{title}</DialogTitle>
            <GlassButton className="glass-icon" onClick={() => setFull(false)} aria-label={en ? 'Close photograph' : '关闭大图'}><X size={19} /></GlassButton>
          </div>
          <DialogDescription className="sr-only">{en ? 'Use left or right arrow to browse.' : '用方向键切换照片。'}</DialogDescription>
          <img className="full-photo" src={photoPath(photo.file)} alt={en ? photo.altEn : photo.alt} width={photo.width} height={photo.height} />
          <div className="gallery-caption">
            <a href={photo.url} target="_blank" rel="noopener noreferrer">{photo.credit}</a>
            <div className="gallery-navigation">
              <GlassButton className="glass-icon" aria-label={previous} onClick={() => move(-1)}><ChevronLeft size={20} /></GlassButton>
              <GlassButton className="glass-icon" aria-label={next} onClick={() => move(1)}><ChevronRight size={20} /></GlassButton>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
