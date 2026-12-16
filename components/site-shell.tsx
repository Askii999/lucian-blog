'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';
import { prepareLandscape, type Theme } from '@/lib/landscape';
import { useMotion } from './atmosphere';
import { GlassButton, GlassStyles } from './glass-controls';
import { HeaderNavigation } from './header-navigation';

export function SiteHeader({ initialTheme }: { initialTheme: Theme }) {
  const path = usePathname() || '/';
  const { enabled } = useMotion();
  const switching = useRef(false);
  const toolbar = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState(initialTheme);
  const room = path === '/about';

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  }, []);

  useEffect(() => {
    const button = toolbar.current?.querySelector('.theme-switch');
    if (!button || !enabled || !document.startViewTransition) return;
    let disposed = false;
    let cancelWarmup: (() => void) | undefined;
    // Wait for the header to be visible so shader compilation doesn't compete
    // with the opening tunnel, or sample a button hidden by the title screen.
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting) || disposed) return;
      observer.disconnect();
      void prepareLandscape(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', room);
      void import('./vendor/liquid-glass/glass-sweep').then(({ warmSweep }) => {
        if (!disposed) cancelWarmup = warmSweep(button, 'center');
      }).catch(() => {});
    });
    observer.observe(button);
    return () => {
      disposed = true;
      observer.disconnect();
      cancelWarmup?.();
    };
  }, [enabled, room]);

  function applyTheme(next: Theme) {
    document.documentElement.dataset.theme = next;
    try { document.cookie = `still-theme=${next}; Path=/; Max-Age=31536000; SameSite=Lax`; } catch {}
    try { localStorage.setItem('still-theme', next); } catch {}
    setTheme(next);
  }

  async function switchTheme(button: HTMLButtonElement) {
    if (switching.current) return;
    const next = theme === 'dark' ? 'light' : 'dark';
    if (!enabled || !document.startViewTransition) {
      applyTheme(next);
      return;
    }

    switching.current = true;
    const change = () => {
      switching.current = false;
      flushSync(() => applyTheme(next));
    };
    const work = prepareLandscape(next, room, 110);
    try {
      const { sweepFrom, sweepPage } = await import('./vendor/liquid-glass/glass-sweep');
      const started = button.isConnected && sweepPage({
        ...sweepFrom(button, 'center'),
        under: null,
        colors: ['#066be8', '#499eff', '#78cbff', '#257ff6'],
        tune: {
          look: 'wave', gather: 65, snap: 110, letGo: 160, run: 720, release: 320,
          wave: {
            travel: 1.45, linger: -.12, rimFade: .86, hairlineLinger: .14,
            hairlineFade: .84, particleLife: .78, particleCount: 48,
          },
        },
        work, change,
      });
      if (started) return;
    } catch {
      // A missing effect chunk must leave the theme switch usable.
    }
    change();
  }

  return (
    <header className="glass-header" data-home={path === '/' ? '' : undefined}>
      <GlassStyles />
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="site-toolbar" ref={toolbar}>
        <HeaderNavigation path={path} />
        <GlassButton className="theme-switch glass-icon" role="switch" aria-checked={theme === 'dark'}
          aria-label="Dark appearance" title={theme === 'dark' ? 'Use light appearance' : 'Use dark appearance'}
          onClick={event => switchTheme(event.currentTarget)}>
          {theme === 'dark' ? <Sun aria-hidden /> : <Moon aria-hidden />}
        </GlassButton>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <Link className="footer-copyright" href="/">© 2026 Lucian</Link>
      <p>By <Link href="/">Lucian</Link>, under the{' '}
        <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" rel="noopener noreferrer" target="_blank">CC BY-NC-SA 4.0 License</a>
      </p>
    </footer>
  );
}
