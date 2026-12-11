'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyText } from '@/lib/clipboard';
import { GlassButton } from './glass-controls';
import { useSiteText } from './site-text';

export function CodeCopy() {
  const label = useSiteText('复制代码');
  const [copied, setCopied] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timeout.current), []);

  return (
    <GlassButton className="glass-icon" aria-label={label} onClick={async event => {
      const code = event.currentTarget.parentElement?.querySelector('pre')?.textContent || '';
      clearTimeout(timeout.current);
      try {
        await copyText(code);
        setCopied(true);
        clearTimeout(timeout.current);
        timeout.current = setTimeout(() => setCopied(false), 1800);
      } catch {
        setCopied(false);
      }
    }}>
      {copied ? <Check size={15} /> : <Copy size={15} />}
    </GlassButton>
  );
}
