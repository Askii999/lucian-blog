'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Toggle } from './bencho/Toggle';
import { GlassStyles } from './glass-controls';
import { HeaderNavigation } from './header-navigation';

export function SiteHeader({ initialTheme }: { initialTheme: 'light' | 'dark' }) {
  const path = usePathname() || '/';
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  }, []);

  function changeTheme(dark: boolean) {
    const next = dark ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    document.cookie = `still-theme=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    try { localStorage.setItem('still-theme', next); } catch {}
    setTheme(next);
  }

  return (
    <header className="glass-header" data-home={path === '/' ? '' : undefined}>
      <GlassStyles />
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="site-toolbar">
        <HeaderNavigation path={path} />
        <div className="theme-switch">
          <Toggle checked={theme === 'dark'} onCheckedChange={changeTheme} label="Dark appearance" />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <a className="footer-copyright" href="/">© 2026 Lucian</a>
      <p>By <a href="/">Lucian</a>, under the{' '}
        <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" rel="noopener noreferrer" target="_blank">CC BY-NC-SA 4.0 License</a>
      </p>
    </footer>
  );
}
