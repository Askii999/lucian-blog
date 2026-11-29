'use client';

import type { ComponentProps, KeyboardEvent, ReactNode } from 'react';
import { useMotion } from './atmosphere';
import { GlassButton as LiquidGlassButton } from './vendor/liquid-glass/glass-button';
import { GlassCard } from './vendor/liquid-glass/glass-card';
import { GlassLens } from './vendor/liquid-glass/glass-lens';

export { GlassStyles } from './vendor/liquid-glass/glass-layer';

export function ReadingGlassCard({ className, children }: { className: string; children: ReactNode }) {
  const { enabled } = useMotion();
  return <GlassCard className={`rounded-[28px] ${className}`} live={enabled} tint={0.4} blur={4}>
    {children}
  </GlassCard>;
}

export function GlassButton({ children, className = '', ...props }: ComponentProps<'button'>) {
  return <LiquidGlassButton asChild tint={0.55} pull={false} className={'glass-control ' + className}>
    <button type="button" {...props}>{children}</button>
  </LiquidGlassButton>;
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
    <div className="glass-tabs journal-tabs" role="tablist" aria-label={label} data-glass-host onKeyDown={selectWithKeys}>
      <GlassLens value={value} disabled={!enabled} />
      {options.map(option => (
        <button key={option.value} id={panel + '-' + option.value} type="button" role="tab"
          aria-selected={value === option.value} aria-controls={panel}
          tabIndex={value === option.value ? 0 : -1} onClick={() => onChange(option.value)}>
          {value === option.value && <span className="glass-selection" data-glass-highlight aria-hidden="true" />}
          <span className="segment-label">{option.label}</span>
        </button>
      ))}
    </div>
  );
}
