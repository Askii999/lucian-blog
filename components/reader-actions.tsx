'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, List, Share2 } from 'lucide-react';
import { copyText } from '@/lib/clipboard';
import { GlassButton } from './glass-controls';
import { GlassMenu, GlassMenuContent, GlassMenuItem, GlassMenuTrigger } from './vendor/liquid-glass/glass-menu';

export function ReaderActions() {
  const tools = useRef<HTMLDivElement>(null);
  const [headings, setHeadings] = useState<{ id: string; label: string }[]>([]);
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => {
    const sections = tools.current?.parentElement?.querySelectorAll<HTMLElement>('article :is(h2,h3)[id]');
    if (sections) setHeadings(Array.from(sections, heading => ({
      id: heading.id, label: heading.textContent || heading.id,
    })));
  }, []);

  async function share() {
    try {
      await copyText(location.href);
      setShareStatus('copied');
    } catch {
      setShareStatus('failed');
    }
  }

  return (
    <div className="note-tools" ref={tools}>
      <span className="comment-state" role="status">
        {shareStatus === 'copied' ? 'Link copied' : shareStatus === 'failed' ? 'Copy the URL from the address bar.' : ''}
      </span>
      <div className="note-actions">
        {headings.length > 1 && (
          <GlassMenu>
            <GlassMenuTrigger className="glass-control"><List size={17} />Contents</GlassMenuTrigger>
            <GlassMenuContent className="glass-menu" align="end">
              {headings.map(({ id, label }) => (
                <GlassMenuItem key={id} onSelect={() => { location.hash = encodeURIComponent(id); }}>
                  {label}
                </GlassMenuItem>
              ))}
            </GlassMenuContent>
          </GlassMenu>
        )}
        <GlassButton className="glass-icon" aria-label="Copy article link" onClick={share}>
          {shareStatus === 'copied' ? <Check size={17} /> : <Share2 size={17} />}
        </GlassButton>
      </div>
    </div>
  );
}
