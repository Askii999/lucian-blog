'use client';

import { GlassActionButton } from './vendor/liquid-glass/glass-action-button';

const blue = ['#0b3fb8', '#0a6cff', '#5aa9ff', '#d6e9ff'];

function prepareHome() {
  return Promise.allSettled([document.fonts.ready, import('@/lib/storm-light.mjs')]);
}

export default function OpeningActionButton({ onEnter }: { onEnter: () => void }) {
  return (
    <GlassActionButton
      autoFocus
      size="lg"
      material="tinted"
      className="opening-action z-[1] bg-[#0a6cff] text-white"
      pendingLabel="Opening"
      successLabel="Ready"
      onAction={prepareHome}
      sweep={{ from: 'center', colors: blue, change: onEnter }}
    >
      get started
    </GlassActionButton>
  );
}
