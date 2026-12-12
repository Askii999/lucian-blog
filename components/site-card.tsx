import type { ReactNode } from 'react';
import { GlassCard } from './vendor/liquid-glass/glass-card';

// Preserve the upstream rim, shadow and refraction. Give text a steadier background.
const surfaces = {
  compact: { tint: 0.57, blur: 2 },
  journal: { tint: 0.72, blur: 3 },
  prose: { tint: 0.82, blur: 3 },
};
const optics = { dark: { tintColor: '#101e36' } };

export function SiteCard({ surface = 'compact', className, children }: {
  surface?: keyof typeof surfaces;
  className: string;
  children: ReactNode;
}) {
  return (
    <GlassCard {...surfaces[surface]} optics={optics} className={'site-card ' + className}>
      {children}
    </GlassCard>
  );
}
