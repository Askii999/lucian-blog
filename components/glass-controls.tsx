'use client';

import Link from 'next/link';
import type { ComponentProps, KeyboardEvent, ReactNode } from 'react';
import { useMotion } from './atmosphere';
import { GlassButton as LiquidGlassButton } from './vendor/liquid-glass/glass-button';
import { GlassLens } from './vendor/liquid-glass/glass-lens';

export { GlassStyles } from './vendor/liquid-glass/glass-layer';

export function GlassButton({ children, className = '', ...props }: ComponentProps<'button'>) {
  return <LiquidGlassButton asChild tint={0.55} pull={false} className={'site-button ' + className}>
    <button type="button" {...props}>{children}</button>
  </LiquidGlassButton>;
}

export function GlassLink({ href, children, className = '' }: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <LiquidGlassButton asChild size="lg" tint={0.52} className={className}>
      <Link href={href}>{children}</Link>
    </LiquidGlassButton>
  );
}

// The header is a group of links. Journal categories control a tab panel.
// Both share the same track, resting highlight and traveling label colors.
export const segmentTrack = 'relative isolate inline-flex items-center gap-1 rounded-full bg-black/[0.05] p-1 dark:bg-white/[0.08]';

export function segmentClass(selected: boolean) {
  const color = selected
    ? 'text-neutral-900 dark:text-white [[data-glass-traveling]_&]:text-neutral-500 dark:[[data-glass-traveling]_&]:text-neutral-400'
    : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white';
  return 'relative inline-flex cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap select-none ' +
    'transition-colors duration-200 outline-none [[data-glass-moving]_&]:transition-none focus-visible:ring-2 focus-visible:ring-[#3291FF] ' + color;
}

export function SegmentLabel({ selected, children }: { selected: boolean; children: ReactNode }) {
  return (
    <>
      {selected && <span aria-hidden data-glass-highlight=""
        className="absolute inset-0 rounded-full [[data-glass-moving]_&]:opacity-0 bg-white dark:bg-neutral-700" />}
      <span className="relative z-20">{children}</span>
    </>
  );
}

export function GlassTabs({ value, options, label, panel, onChange }: {
  value: string;
  options: readonly { value: string; label: ReactNode }[];
  label: string;
  panel: string;
  onChange: (value: string) => void;
}) {
  const { enabled } = useMotion();
  function selectWithKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const current = options.findIndex(option => option.value === value);
    const direction = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
      : (current + direction + options.length) % options.length;
    onChange(options[next].value);
    event.currentTarget.querySelectorAll('button')[next]?.focus();
  }
  return (
    <div className={segmentTrack + ' journal-tabs'} role="tablist" aria-label={label} data-glass-host onKeyDown={selectWithKeys}>
      <GlassLens value={value} disabled={!enabled} />
      {options.map(option => (
        <button key={option.value} id={panel + '-' + option.value} type="button" role="tab"
          className={segmentClass(value === option.value)}
          aria-selected={value === option.value} aria-controls={panel}
          tabIndex={value === option.value ? 0 : -1} onClick={() => onChange(option.value)}>
          <SegmentLabel selected={value === option.value}>{option.label}</SegmentLabel>
        </button>
      ))}
    </div>
  );
}
