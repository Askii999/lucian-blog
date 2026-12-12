'use client';

import { prepareLandscape } from '@/lib/landscape';
import { GlassActionButton } from './vendor/liquid-glass/glass-action-button';

const sweep = {
  from: 'center',
  colors: ['#203760', '#5d90cf', '#accff0', '#ffe2cc'],
  tune: {
    gather: 430, snap: 230, run: 970, rippleRun: 650,
    wave: {
      travel: 2, rimFade: 1.65, hairlineLinger: 0.34, hairlineFade: 1.6,
      particleCount: 42, particleLife: 1.72,
    },
  },
} as const;

function prepareHome() {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  return Promise.allSettled([document.fonts.ready, prepareLandscape(theme)]);
}

export default function OpeningActionButton({ onEnter }: { onEnter: () => void }) {
  return (
    <GlassActionButton
      autoFocus
      size="lg"
      material="tinted"
      className="opening-action z-[1] bg-[#3267ae] text-white"
      pendingLabel="Opening"
      successLabel="Ready"
      onAction={prepareHome}
      sweep={{ ...sweep, change: onEnter }}
    >
      get started
    </GlassActionButton>
  );
}
