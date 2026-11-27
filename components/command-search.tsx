'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';
import { GlassButton } from './glass-controls';
import { useLanguage } from './language';

export type SearchEntry = { slug: string; title: string; date: string; tags: string[]; excerpt: string };

export function CommandSearch({ posts }: { posts: SearchEntry[] }) {
  const { language } = useLanguage();
  const en = language === 'en';
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const results = posts.filter(post => {
    const text = [post.title, post.excerpt, ...post.tags].join(' ').toLowerCase();
    return tokens.every(token => text.includes(token));
  }).slice(0, 8);
  const index = Math.min(active, results.length - 1);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(!open);
        if (open) {
          setQuery('');
          setActive(0);
        }
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [open]);

  function changeOpen(value: boolean) {
    setOpen(value);
    if (!value) {
      setQuery('');
      setActive(0);
    }
  }

  return (
    <>
      <GlassButton ref={trigger} className="search-trigger glass-icon" aria-label={en ? 'Search the journal' : '搜索手记'}
        aria-haspopup="dialog" aria-expanded={open} onClick={() => changeOpen(true)}>
        <Search size={18} aria-hidden="true" />
      </GlassButton>
      <Dialog open={open} onOpenChange={changeOpen}>
        <DialogContent className="glass-window command-window" initialFocus={input} finalFocus={trigger} showCloseButton={false}>
          <div className="window-bar">
            <DialogTitle>{en ? 'Search the journal' : '搜索手记'}</DialogTitle>
            <GlassButton className="glass-icon" onClick={() => changeOpen(false)} aria-label={en ? 'Close search' : '关闭搜索'}><X size={17} /></GlassButton>
          </div>
          <DialogDescription className="sr-only">{en ? 'Search titles, descriptions and tags.' : '搜索文章标题、摘要和标签。'}</DialogDescription>
          <label className="glass-input command-field">
            <Search size={20} aria-hidden="true" />
            <input ref={input} type="search" autoComplete="off"
              aria-label={en ? 'Search titles or tags' : '输入标题或标签'}
              placeholder={en ? 'Find a note…' : '输入标题或标签…'} value={query}
              onChange={event => { setQuery(event.target.value); setActive(0); }}
              onKeyDown={event => {
                if (!results.length) return;
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault();
                  setActive((index + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
                }
                if (event.key === 'Enter') {
                  event.preventDefault();
                  location.assign('/posts/' + results[index].slug);
                }
              }}
            />
          </label>
          <ul className="command-results" aria-label={en ? 'Results' : '搜索结果'}>
            {results.map((post, i) => (
              <li key={post.slug}>
                <a className="command-result" data-selected={i === index} href={'/posts/' + post.slug}
                  onPointerEnter={() => setActive(i)}>
                  <span>{post.title}</span><time dateTime={post.date}>{post.date}</time><ArrowUpRight size={17} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
          <p className="command-empty" role="status">{results.length ? (en ? `${results.length} results` : `${results.length} 条结果`) : en ? 'No notes found.' : '没有找到手记。'}</p>
        </DialogContent>
      </Dialog>
    </>
  );
}
