'use client';

import Link from 'next/link';
import { useMotion } from './atmosphere';
import { NavigationLens } from './navigation-lens';

const tabs = [
  { href: '/', label: 'Lucian' },
  { href: '/blog', label: 'Journal' },
  { href: '/explore', label: 'Explore' },
  { href: '/links', label: 'Friends' },
  { href: '/about', label: 'About' },
];

const optionSize = 'h-7 px-[clamp(2px,8vw_-_24px,1rem)] text-[11px] min-[360px]:h-8 min-[360px]:text-xs ' +
  'min-[512px]:h-10 min-[512px]:text-sm';

export function HeaderNavigation({ path }: { path: string }) {
  const { enabled } = useMotion();
  const active = /^\/(blog|posts|archives|tags)(\/|$)/.test(path) ? '/blog' : path;

  return (
    <nav aria-label="Main navigation" data-glass-host="" className="relative isolate inline-flex items-center gap-1 rounded-full p-1 select-none">
      <NavigationLens value={active} disabled={!enabled} />
      {tabs.map(({ href, label }) => {
        const selected = href === active;
        return (
          <Link key={href} href={href} data-glass-option="" draggable={false}
            aria-current={selected ? (href === path ? 'page' : 'location') : undefined}
            className={'relative inline-flex items-center justify-center rounded-full font-semibold whitespace-nowrap ' + optionSize}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
