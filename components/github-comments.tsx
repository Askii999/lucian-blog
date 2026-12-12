'use client';

import { useEffect, useRef, useState } from 'react';
import type { GiscusConfig } from '@/lib/giscus';

const origin = 'https://giscus.app';
type CommentStatus = 'loading' | 'ready' | 'error';

function theme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function mountComments(container: HTMLElement, slug: string, config: GiscusConfig, setStatus: (state: CommentStatus) => void) {
  const embed = document.createElement('div');
  embed.className = 'giscus';
  container.replaceChildren(embed);
  setStatus('loading');
  const timeout = window.setTimeout(() => setStatus('error'), 8000);

  function finish(status: CommentStatus) {
    window.clearTimeout(timeout);
    setStatus(status);
  }

  function receive(event: MessageEvent) {
    const frame = container.querySelector('iframe');
    if (event.origin !== origin || !frame || event.source !== frame.contentWindow) return;
    const payload = event.data?.giscus;
    if (!payload || typeof payload !== 'object') return;
    // Giscus creates a new discussion when its first comment is posted.
    if (typeof payload.error === 'string') {
      finish(payload.error.includes('Discussion not found') ? 'ready' : 'error');
    } else if (payload.resizeHeight > 0 || payload.discussion) {
      finish('ready');
    }
  }

  const observer = new MutationObserver(() => {
    const frame = container.querySelector('iframe');
    frame?.contentWindow?.postMessage({ giscus: { setConfig: { theme: theme() } } }, origin);
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('message', receive);

  const script = document.createElement('script');
  script.src = origin + '/client.js';
  script.async = true;
  script.crossOrigin = 'anonymous';
  Object.assign(script.dataset, {
    ...config, mapping: 'specific', term: '/posts/' + slug, strict: '1', reactionsEnabled: '1',
    emitMetadata: '1', inputPosition: 'top', theme: theme(), lang: 'en', loading: 'eager',
  });
  script.onerror = () => finish('error');
  container.appendChild(script);

  return () => {
    script.onerror = null;
    window.clearTimeout(timeout);
    window.removeEventListener('message', receive);
    observer.disconnect();
    container.replaceChildren();
  };
}

function Discussion({ config, slug }: { slug: string; config: GiscusConfig }) {
  const host = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<CommentStatus | 'waiting'>('waiting');
  const [attempt, setAttempt] = useState(0);
  const { repo, repoId, category, categoryId } = config;

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    const mount = () => mountComments(container, slug, { repo, repoId, category, categoryId }, setStatus);
    if (attempt || !('IntersectionObserver' in window) || new URLSearchParams(location.search).has('giscus')) {
      return mount();
    }
    let unmount: (() => void) | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || unmount) return;
      observer.disconnect();
      unmount = mount();
    }, { rootMargin: '600px' });
    observer.observe(container);
    return () => {
      observer.disconnect();
      observer.takeRecords();
      unmount?.();
    };
  }, [slug, repo, repoId, category, categoryId, attempt]);

  return (
    <>
      {status === 'loading' && <p className="comment-state" role="status">Loading comments…</p>}
      {status === 'error' && (
        <div className="comment-state" role="status">
          <p>Comments could not load.</p>
          <button className="text-link" type="button" onClick={() => setAttempt(value => value + 1)}>Try again</button>
          {' · '}
          <a className="text-link" href={'https://github.com/' + repo + '/discussions'} target="_blank" rel="noopener noreferrer">
            View on GitHub
          </a>
        </div>
      )}
      <div ref={host} />
    </>
  );
}

export function GithubComments({ slug, config }: { slug: string; config: GiscusConfig | null }) {
  return (
    <section className="note-comments" id="comments" aria-labelledby="comments-title" data-comments-provider="giscus">
      <div className="comments-heading"><h2 id="comments-title">Comments</h2></div>
      {config ? <Discussion slug={slug} config={config} /> : (
        <p className="comment-state" role="status">Comments are not open yet.</p>
      )}
    </section>
  );
}
