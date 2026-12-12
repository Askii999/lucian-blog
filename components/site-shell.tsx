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
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  }, []);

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
    const work = prepareLandscape(next);
    try {
      const { sweepFrom, sweepPage } = await import('./vendor/liquid-glass/glass-sweep');
      const started = button.isConnected && sweepPage({
        ...sweepFrom(button, 'center'),
        under: null,
        colors: next === 'dark'
          ? ['#081936', '#254779', '#6f90c9', '#c3dbff']
          : ['#6085ac', '#9abff0', '#ffd8c8', '#fff7e9'],
        tune: { look: 'band', gather: 120, snap: 100, run: 590, rippleRun: 460, release: 420, line: 15, dots: 0 },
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
      <div className="site-toolbar">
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
