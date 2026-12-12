'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, List, Share2 } from 'lucide-react';
import { CopyButton } from './copy-button';
import { GlassMenu, GlassMenuContent, GlassMenuItem, GlassMenuTrigger } from './vendor/liquid-glass/glass-menu';

function articleLink() {
  const url = new URL(location.href);
  url.searchParams.delete('giscus');
  return url.href;
}

export function ReaderActions() {
  const tools = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const [headings, setHeadings] = useState<{ id: string; label: string }[]>([]);

  useEffect(() => {
    const toolbar = tools.current;
    const article = toolbar?.closest('article');
    const content = article?.querySelector('.note-content');
    const bar = progress.current;
    if (!toolbar || !article || !content || !bar) return;
    const sections = content.querySelectorAll<HTMLElement>('h2[id], h3[id]');
    setHeadings(Array.from(sections, heading => ({ id: heading.id, label: heading.textContent || heading.id })));

    const update = () => {
      const { top, height } = content.getBoundingClientRect();
      const available = window.innerHeight - toolbar.offsetHeight;
      const distance = Math.max(1, height - available);
      const fraction = Math.min(1, Math.max(0, (toolbar.offsetHeight - top) / distance));
      bar.hidden = height <= available;
      bar.style.transform = 'scaleX(' + fraction + ')';
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(content);
    observer.observe(toolbar);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div className="note-tools" ref={tools}>
      <Link href="/blog" className="journal-back"><ArrowLeft size={16} />Journal</Link>
      <div className="note-actions">
        {headings.length > 1 && (
          <GlassMenu>
            <GlassMenuTrigger className="contents-button"><List size={17} />Contents</GlassMenuTrigger>
            <GlassMenuContent className="glass-menu" align="end">
              {headings.map(({ id, label }) => (
                <GlassMenuItem key={id} onSelect={() => { location.hash = encodeURIComponent(id); }}>
                  {label}
                </GlassMenuItem>
              ))}
            </GlassMenuContent>
          </GlassMenu>
        )}
        <CopyButton label="Copy article link" read={articleLink} success="Link copied" failure="Copy the URL from the address bar.">
          <Share2 size={17} />
        </CopyButton>
      </div>
      <span ref={progress} className="reading-progress" aria-hidden="true" />
    </div>
  );
}
