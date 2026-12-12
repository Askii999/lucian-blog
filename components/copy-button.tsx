'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Check, CircleAlert } from 'lucide-react';
import { copyText } from '@/lib/clipboard';
import { GlassButton } from './glass-controls';

type CopyProps = {
  label: string;
  success: string;
  failure: string;
  read: (button: HTMLButtonElement) => string;
  children: ReactNode;
};

export function CopyButton({ label, success, failure, read, children }: CopyProps) {
  const [status, setStatus] = useState<'idle' | 'pending' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    if (status !== 'copied' && status !== 'failed') return;
    const timer = window.setTimeout(() => setStatus('idle'), 2400);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy(button: HTMLButtonElement) {
    if (status === 'pending') return;
    setStatus('pending');
    try {
      await copyText(read(button));
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  }

  return (
    <>
      <GlassButton className="glass-icon" aria-label={label} onClick={event => copy(event.currentTarget)}>
        {status === 'copied' ? <Check size={17} /> : status === 'failed' ? <CircleAlert size={17} /> : children}
      </GlassButton>
      <span className="copy-status" role="status">
        {status === 'copied' ? success : status === 'failed' ? failure : ''}
      </span>
    </>
  );
}
