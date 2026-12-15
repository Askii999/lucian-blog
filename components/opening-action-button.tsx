'use client';

import { gatherMs } from '@/lib/opening-tunnel-motion';
import { GlassActionButton } from './vendor/liquid-glass/glass-action-button';

export default function OpeningActionButton({ onPress, onRelease }: {
  onPress: () => void;
  onRelease: () => void;
}) {
  return (
    <GlassActionButton
      size="lg"
      material="clear"
      tint={.14}
      className="opening-action z-[1]"
      onAction={async () => {
        onPress();
        await new Promise<void>(resolve => window.setTimeout(resolve, gatherMs));
        onRelease();
      }}
    >
      get started
    </GlassActionButton>
  );
}
