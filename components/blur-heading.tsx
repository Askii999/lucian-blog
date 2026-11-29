'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import TextEngine from 'spring-text-engine';
import { useMotion } from './atmosphere';

export const HeadingReady = createContext(true);

const letterOut = { opacity: 0, filter: 'blur(8px)' };
const letterIn = { opacity: 1, filter: 'blur(0px)' };
const letterConfig = { tension: 200, friction: 24 };

export function HomeTitleLine({ children, className, delay = 0 }: { children: string; className: string; delay?: number }) {
  const ready = useContext(HeadingReady);
  const { enabled } = useMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!ready || !mounted || !enabled) return <span className={className}>{children}</span>;
  return (
    <TextEngine className={className} tag="span" mode="once" letterDelayIn={delay}
      letterOut={letterOut} letterIn={letterIn} letterConfig={letterConfig} letterStagger={68}>
      {children}
    </TextEngine>
  );
}
