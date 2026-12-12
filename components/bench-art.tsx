'use client';
import {useEffect,useRef} from 'react';
import {panelHeight,panelGeometry,PANEL_COUNT} from '@/lib/bench-panels';
import {useMotion} from './atmosphere';

// Independent geometry; motion model informed by Linear's public Benefits component.
export function BenchArt({ kind, title }: { title: string; kind: 'reading' | 'markdown' | 'palette' }) {
 const ref = useRef<HTMLButtonElement>(null);
 const { enabled } = useMotion();
 useEffect(() => {
  const button = ref.current;
  if (!button || !enabled) return;
  const svg = button.querySelector('svg')!;
  let releaseTimer = 0;
  const pieces = Array.from(svg.querySelectorAll<SVGGElement>('.wire-piece'), group => {
   const panel = Number(group.dataset.panelIndex);
   return { group, panel, height: kind === 'palette' ? panelHeight(panel) : 0, position: 0, velocity: 0 };
  });
  const stiffness = kind === 'palette' ? 150 : 190;
  let mouseX = Infinity;
  let selected = -1;
  let visible = false;
  let frame: number | null = null;
  let previous = 0;

  function schedule() {
   if (visible && !document.hidden && frame === null) frame = requestAnimationFrame(draw);
  }

  function render(piece: typeof pieces[number], position: number) {
   if (kind === 'palette') {
    const { face, edge } = panelGeometry(piece.panel, piece.height + position);
    piece.group.children[0].setAttribute('d', face);
    piece.group.children[1].setAttribute('d', edge);
   } else {
    piece.group.style.transform = position === 0 ? '' : `translateY(${-position}px)`;
   }
  }

  function draw(time: number) {
   frame = null;
   const dt = previous ? Math.min((time - previous) / 1000, 0.025) : 0.016;
   const pointing = Number.isFinite(mouseX);
   const peak = Math.max(0, Math.min(PANEL_COUNT - 1, Math.round((mouseX - 94) / 9)));
   let moving = false;
   pieces.forEach((piece, index) => {
    let target = 0;
    if (kind === 'reading' && selected >= 0 && index >= 4 - selected) target = (index - (4 - selected) + 1) * 8;
    if (kind === 'markdown' && pointing) target = Math.max(0, 1 - Math.abs(mouseX - (75 + index * 52)) / 100) * 12;
    if (kind === 'palette' && pointing) target = panelHeight(piece.panel, peak) - piece.height;
    if (piece.position === target && piece.velocity === 0) return;

    const oldPosition = piece.position;
    piece.velocity += (stiffness * (target - piece.position) - 18 * piece.velocity) * dt;
    piece.position += piece.velocity * dt;
    if (Math.abs(target - piece.position) < 0.01 && Math.abs(piece.velocity) < 0.05) {
     piece.position = target;
     piece.velocity = 0;
    } else {
     moving = true;
    }
    if (piece.position !== oldPosition) render(piece, piece.position);
   });
   previous = moving ? time : 0;
   if (moving) schedule();
  }

  function move(event: PointerEvent) {
   window.clearTimeout(releaseTimer);
   const bounds = svg.getBoundingClientRect();
   if (!bounds.width || !bounds.height) return;
   mouseX = (event.clientX - bounds.left) / bounds.width * 320;
   selected = Math.max(0, Math.min(4, Math.floor((event.clientY - bounds.top) / bounds.height * 5)));
   schedule();
  }

  function leave() {
   mouseX = Infinity;
   selected = -1;
   schedule();
  }

  function release(event: PointerEvent) {
   if (event.pointerType === 'touch') releaseTimer = window.setTimeout(leave, 500);
  }

  function exit(event: PointerEvent) {
   if (event.pointerType !== 'touch') leave();
  }

  function activate(event: MouseEvent) {
   if (event.detail !== 0) return;
   window.clearTimeout(releaseTimer);
   mouseX = 160;
   selected = 3;
   schedule();
   releaseTimer = window.setTimeout(leave, 650);
  }

  function syncVisibility() {
   if (visible && !document.hidden) {
    schedule();
   } else if (frame !== null) {
    cancelAnimationFrame(frame);
    frame = null;
    previous = 0;
   }
  }

  const observer = new IntersectionObserver(([entry]) => {
   visible = entry.isIntersecting;
   syncVisibility();
  });
  observer.observe(svg);
  button.addEventListener('pointerdown', move);
  button.addEventListener('pointermove', move);
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', leave);
  button.addEventListener('pointerleave', exit);
  button.addEventListener('click', activate);
  document.addEventListener('visibilitychange', syncVisibility);
  return () => {
   if (frame !== null) cancelAnimationFrame(frame);
   observer.disconnect();
   window.clearTimeout(releaseTimer);
   button.removeEventListener('pointerdown', move);
   button.removeEventListener('pointermove', move);
   button.removeEventListener('pointerup', release);
   button.removeEventListener('pointercancel', leave);
   button.removeEventListener('pointerleave', exit);
   button.removeEventListener('click', activate);
   document.removeEventListener('visibilitychange', syncVisibility);
   for (const piece of pieces) if (piece.position !== 0) render(piece, 0);
  };
 }, [kind, enabled]);
 const tile=(x:number,y:number,w:number,d:number,h:number,key:number)=>{
  const top=`M${x} ${y} l${w} ${-w*.5} l${d} ${d*.5} l${-w} ${w*.5} Z`;
  const sides=`M${x} ${y} v${h} l${d} ${d*.5} l${w} ${-w*.5} v${-h} l${-w} ${w*.5} Z`;
  return <g key={key} className="wire-piece"><path d={sides}/><path d={top}/><path className="wire-seam" d={`M${x+d} ${y+d*.5} v${h}`}/>{kind==='markdown'&&Array.from({length:12},(_,j)=><circle className="module-light" key={j} cx={x+w+(j%4-1.5)*3} cy={y-w*.5+8+Math.floor(j/4)*2} r=".6"/>)}</g>;
 };
 return <button ref={ref} type="button" className="experiment-block-art" aria-label={'Animate ' + title} disabled={!enabled}>
 <svg className={'wire-art wire-'+kind} viewBox={kind === 'palette' ? '0 -7 320 280' : '0 0 320 280'} aria-hidden="true">
 {kind==='reading'&&Array.from({length:5},(_,i)=>tile(45,192-i*22,115,115,16,i))}
 {kind==='markdown'&&[[126,69,66,66,82],[54,112,66,66,66],[199,119,66,45,45],[126,176,66,66,40]].map(([x,y,w,d,h],i)=>tile(x-25,y,w,d,h,i))}
 {kind==='palette'&&Array.from({length:PANEL_COUNT},(_,i)=>PANEL_COUNT-1-i).map(i=>{const g=panelGeometry(i,panelHeight(i));return <g className="wire-piece" data-panel-index={i} key={i}><path d={g.face}/><path className="wire-seam" d={g.edge}/></g>;})}

 </svg></button>;
}
