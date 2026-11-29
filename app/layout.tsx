import './glass/entry.css';
import type { Metadata } from 'next';
import {cookies} from 'next/headers';
import {themeBootstrap} from '@/lib/theme-bootstrap';
import { SiteHeader, SiteFooter } from '@/components/site-shell';
import { OpeningExperience } from '@/components/opening-experience';
import { DotRingCursor } from '@/components/dot-ring-cursor';
import { LanguageProvider } from '@/components/language';
import {
  MotionProvider,
} from '@/components/atmosphere';
import { getSiteCopy } from '@/lib/content';
export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL('https://lucian.me.uk'),
    title: { default: "Lucian’s Blog", template: '%s · Lucian' },
    description: 'Articles and experiments.',
    icons: { icon: '/favicon.svg?v=neutral' },
    alternates: { types: { 'application/rss+xml': '/feed.xml' } },
  };
}
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const theme=(await cookies()).get('still-theme')?.value==='dark'?'dark':'light';
  return (
    <html data-theme={theme} lang="en-US" suppressHydrationWarning>
      <head><link rel="preload" href="/fonts/coral/general-sans-600.woff2" as="font" type="font/woff2" crossOrigin="anonymous"/><script dangerouslySetInnerHTML={{__html:themeBootstrap}}/></head>
      <body className="glass-site">
        <LanguageProvider language="en" copy={getSiteCopy()}>
          <MotionProvider>
            <DotRingCursor />
            <OpeningExperience>
              <SiteHeader initialTheme={theme}/>
              <main id="main" tabIndex={-1}>{children}</main>
              <SiteFooter />
            </OpeningExperience>
          </MotionProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}





