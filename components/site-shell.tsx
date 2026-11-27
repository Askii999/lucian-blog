'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowUpRight, BookOpen, Check, Compass, Ellipsis, Globe, Moon, Rss, Sun } from 'lucide-react';
import { useLanguage } from './language';
import { useMotion } from './atmosphere';
import { CommandSearch, type SearchEntry } from './command-search';
import { GlassStyles } from './glass-controls';
import { GlassMenu, GlassMenuTrigger, GlassMenuContent, GlassMenuItem, GlassMenuSeparator } from './vendor/liquid-glass/glass-menu';

const locales = [['zh', '简体中文'], ['zh-Hant', '繁體中文'], ['en', 'English']] as const;

function chooseLanguage(value: string) {
  document.cookie = `still-language=${value}; Path=/; Max-Age=31536000; SameSite=Lax`;
  location.reload();
}

export function SiteHeader({ author, initialTheme, posts }: {
  author: string;
  initialTheme: 'light' | 'dark';
  posts: SearchEntry[];
}) {
  const { language } = useLanguage();
  const { enabled, toggle: toggleMotion } = useMotion();
  const en = language === 'en';
  const path = usePathname() || '/';
  const [theme, setTheme] = useState(initialTheme);
  const journalActive = /^\/(blog|posts|archives|tags)(\/|$)/.test(path);

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  }, []);

  function changeTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    document.cookie = `still-theme=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    try { localStorage.setItem('still-theme', next); } catch {}
    setTheme(next);
  }

  return (
    <header className="glass-header">
      <GlassStyles />
      <a className="skip-link" href="#main">{en ? 'Skip to content' : '跳到正文'}</a>
      <div className="site-toolbar glass-surface">
        <a className="site-wordmark" href="/" aria-label={en ? author + '’s home' : author + ' 的主页'}>
          <img src="/favicon.svg" alt="" width={23} height={23} />
          <span>{author}</span>
        </a>
        <nav className="toolbar-navigation" aria-label={en ? 'Main navigation' : '主导航'}>
          <a className="glass-control" href="/blog" aria-current={journalActive ? 'page' : undefined}>
            <BookOpen size={16} aria-hidden="true" />{en ? 'Journal' : '手记'}
          </a>
          <a className="glass-control" href="/explore" aria-current={path === '/explore' ? 'page' : undefined}>
            <Compass size={16} aria-hidden="true" />{en ? 'Explore' : '探索'}
          </a>
        </nav>
        <div className="toolbar-actions">
          <CommandSearch posts={posts} />
          <GlassMenu>
            <GlassMenuTrigger className="glass-control glass-icon toolbar-menu" aria-label={en ? 'Site menu' : '站点菜单'}><Ellipsis size={22} /></GlassMenuTrigger>
            <GlassMenuContent align="end" sideOffset={12} className="glass-menu">
              <GlassMenuItem onSelect={() => location.assign('/about')}>{en ? 'About' : '关于'}</GlassMenuItem>
              <GlassMenuItem onSelect={() => location.assign('/links')}>{en ? 'Friends' : '友链'}</GlassMenuItem>
              <GlassMenuItem onSelect={() => location.assign('/feed.xml')}>RSS <Rss size={15} /></GlassMenuItem>
              <GlassMenuSeparator className="menu-divider" />
              <GlassMenuItem onSelect={changeTheme}>{theme === 'dark' ? (en ? 'Light appearance' : '浅色外观') : (en ? 'Dark appearance' : '深色外观')}{theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}</GlassMenuItem>
              <GlassMenuItem onSelect={toggleMotion}>{enabled ? (en ? 'Reduce motion' : '减弱动画') : (en ? 'Enable motion' : '启用动画')}</GlassMenuItem>
            </GlassMenuContent>
          </GlassMenu>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ author }: { author: string }) {
  const { language } = useLanguage();
  const en = language === 'en';
  return (
    <footer className="site-footer">
      <span>© 2026 {author}</span>
      <nav aria-label={en ? 'Footer links' : '页脚链接'}>
        <a href="/about">{en ? 'About' : '关于'}</a>
        <a href="/links">{en ? 'Friends' : '友链'}</a>
        <a href="/feed.xml">RSS</a>
        <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" rel="noopener noreferrer" target="_blank">
          CC BY-NC-SA 4.0 <ArrowUpRight size={12} aria-hidden="true" />
        </a>
      </nav>
      <GlassMenu>
        <GlassMenuTrigger className="glass-control locale-trigger" aria-label="语言 / Language">
          <Globe size={16} aria-hidden="true" />{locales.find(([value]) => value === language)?.[1]}
        </GlassMenuTrigger>
        <GlassMenuContent align="end" side="top" className="glass-menu">
          {locales.map(([value, label]) => (
            <GlassMenuItem key={value} onSelect={() => chooseLanguage(value)}>
              {label}{value === language && <Check size={16} aria-hidden="true" />}
            </GlassMenuItem>
          ))}
        </GlassMenuContent>
      </GlassMenu>
    </footer>
  );
}
