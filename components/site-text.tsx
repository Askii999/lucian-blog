'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { copyText, type CopyEntries } from '@/lib/site-copy';

const SiteCopy = createContext<CopyEntries>({});

export function SiteCopyProvider({ entries, children }: { entries: CopyEntries; children: ReactNode }) {
  return <SiteCopy.Provider value={entries}>{children}</SiteCopy.Provider>;
}

export function useSiteText(text: string) {
  return copyText(text, useContext(SiteCopy));
}

export function SiteText({ text }: { text: string }) {
  return <>{useSiteText(text)}</>;
}
