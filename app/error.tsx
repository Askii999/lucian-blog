'use client';

import { GlassButton } from '@/components/glass-controls';
import { SiteText } from '@/components/site-text';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="not-found">
      <h1><SiteText text="暂时没能打开这一页。" /></h1>
      <GlassButton onClick={reset}>
        <SiteText text="重新加载" />
      </GlassButton>
    </div>
  );
}
