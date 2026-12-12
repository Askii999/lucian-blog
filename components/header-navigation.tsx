'use client';

import Link from 'next/link';
import { useMotion } from './atmosphere';
import { GlassLens } from './vendor/liquid-glass/glass-lens';

const tabs = [
  { href: '/', label: 'Lucian' },
  { href: '/blog', label: 'Journal' },
  { href: '/explore', label: 'Explore' },
  { href: '/links', label: 'Friends' },
  { href: '/about', label: 'About' },
];

const optionClass = 'relative inline-flex cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap select-none ' +
  'transition-colors duration-200 outline-none [[data-glass-moving]_&]:transition-none focus-visible:ring-2 focus-visible:ring-[#3291FF]';
const optionSize = 'h-7 px-[clamp(2px,8vw_-_24px,1rem)] text-[11px] min-[360px]:h-8 min-[360px]:text-xs ' +
  'min-[512px]:h-10 min-[512px]:text-sm';
const selectedColor = 'text-neutral-900 dark:text-white [[data-glass-traveling]_&]:text-neutral-500 dark:[[data-glass-traveling]_&]:text-neutral-400';
const optionColor = 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white';

export function HeaderNavigation({ path }: { path: string }) {
  const { enabled } = useMotion();
  const active = /^\/(blog|posts|archives|tags)(\/|$)/.test(path) ? '/blog' : path;

  return (
    <nav aria-label="Main navigation" data-glass-host=""
      className="relative isolate inline-flex items-center gap-1 rounded-full bg-black/[0.05] p-1 dark:bg-white/[0.08]">
      <GlassLens value={active} orientation="horizontal" disabled={!enabled} />
      {tabs.map(({ href, label }) => {
        const selected = href === active;
        return (
          <Link key={href} href={href} data-glass-option="" draggable={false}
            aria-current={selected ? (href === path ? 'page' : 'location') : undefined}
            className={`${optionClass} ${optionSize} ${selected ? selectedColor : optionColor}`}>
            {selected && (
              <span aria-hidden data-glass-highlight=""
                className="absolute inset-0 rounded-full [[data-glass-moving]_&]:opacity-0 bg-white dark:bg-neutral-700" />
            )}
            <span className="relative z-20">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
