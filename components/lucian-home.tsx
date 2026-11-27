'use client';

import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import { AsciiWake } from './ascii-wake';
import { GlassLink } from './glass-controls';
import { GlassCard } from './vendor/liquid-glass/glass-card';
import { ArticleRow } from './journal';
import { useLanguage } from './language';
import { explorePhotos } from '@/lib/explore-photos';
import type { Post } from '@/lib/types';

export function LucianHome({ posts }: { posts: Post[] }) {
  const { language } = useLanguage();
  const en = language === 'en';
  const photo = explorePhotos[explorePhotos.length - 1];
  return (
    <div className="new-home">
      <section className="glass-hero" aria-labelledby="welcome-title">
        <AsciiWake />
        <div className="hero-inner container">
          <h1 id="welcome-title">{en ? <>Hello,<br />I’m Lucian.</> : <>你好，<br />我是 Lucian<span className="accent-dot">。</span></>}</h1>
          <p>{en ? 'Notes on technology and life.' : '记录技术，也记录生活。'}</p>
          <div className="hero-actions">
            <GlassLink className="hero-primary" href="/blog">{en ? 'Read the journal' : '阅读手记'}<ArrowRight size={19} aria-hidden="true" /></GlassLink>
            <a className="glass-control glass-icon" href="#recent" aria-label={en ? 'Jump to recent notes' : '跳到最近手记'}><ArrowDown size={18} aria-hidden="true" /></a>
          </div>
        </div>
      </section>
      <div className="home-content container">
        <section id="recent" className="home-recent" aria-labelledby="recent-heading">
          <div className="section-bar">
            <h2 id="recent-heading">{en ? 'Recent notes' : '最近手记'}</h2>
            <a className="glass-control" href="/blog">{en ? 'View all' : '全部'}<ArrowUpRight size={15} aria-hidden="true" /></a>
          </div>
          <div className="notes-list">
            {posts.slice(0, 3).map(post => <ArticleRow post={post} key={post.slug} />)}
            {!posts.length && <p className="notes-empty">{en ? 'No published notes yet.' : '还没有公开的手记。'}</p>}
          </div>
        </section>
        <section className="home-explore" aria-labelledby="explore-title">
          <a className="home-photo photo-surface" href="/explore">
            <img src={'/images/explore/' + photo.file} alt={en ? photo.altEn : photo.alt} width={photo.width} height={photo.height} loading="lazy" />
            <GlassCard className="home-photo-caption glass-surface rounded-[22px]" tint={0.78} blur={10}>
              <h2 id="explore-title">{en ? 'Explore' : '探索'}</h2>
              <span className="glass-control glass-icon"><ArrowUpRight size={18} aria-hidden="true" /></span>
            </GlassCard>
          </a>
        </section>
      </div>
    </div>
  );
}
