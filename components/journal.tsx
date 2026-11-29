'use client';
import {useEffect,useMemo,useState} from 'react';
import {ArrowUpRight, Braces, Coffee} from 'lucide-react';
import type {Post} from '@/lib/types';
import {postSection} from '@/lib/post-section';
import {GlassButton, GlassTabs, ReadingGlassCard} from './glass-controls';
import {GlassSearch, type GlassSearchLayer} from './vendor/liquid-glass/glass-search';

const searchOptics = { borderWidth: 1, borderAlpha: 0.42, outlineAlpha: 0, outlineWidth: 0, shadow: 0.14, shadowFlush: false };

export function ArticleRow({post:source}:{post:Post;index?:number}){
 const post=source;
 return <a className="note-entry" href={'/posts/'+post.slug}>
  <div className="entry-copy"><h2>{post.title}</h2>{post.tags.length>0&&<div className="note-tags">{post.tags.map(tag=><span key={tag}>{tag.replace(/^#+\s*/, '')}</span>)}</div>}</div>
  <span className="entry-tail"><time className="entry-date num" dateTime={post.date}>{post.date.replaceAll('-','.')}</time><ArrowUpRight size={17} aria-hidden="true" /></span>
 </a>;
}

export function Journal({posts,initialSection='all'}:{posts:Post[];initialSection?:string}){
 const [section,setSection]=useState(initialSection),[limit,setLimit]=useState(5);
 useEffect(()=>{
  const sync=()=>{const value=new URLSearchParams(location.search).get('category');setSection(value==='tech'||value==='life'?value:'all');setLimit(5);};
  sync();window.addEventListener('popstate',sync);
  return()=>window.removeEventListener('popstate',sync);
 },[]);
 function chooseSection(value:string){setSection(value);setLimit(5);const url=new URL(location.href);if(value==='all')url.searchParams.delete('category');else url.searchParams.set('category',value);history.pushState(null,'',url.pathname+url.search+url.hash);}
 const filtered=[...posts].sort((a,b)=>b.date.localeCompare(a.date)).filter(post=>section==='all'||postSection(post)===section);
 const searchLayers=useMemo<GlassSearchLayer[]>(() => [
  {value:'tech',label:'Tech',icon:<Braces />},
  {value:'life',label:'Life',icon:<Coffee />},
 ].filter(layer=>section==='all'||layer.value===section).map(layer=>({
  ...layer,
  items: posts.filter(post=>postSection(post)===layer.value).map(post=>({
   value:post.slug,label:post.title,description:post.excerpt||undefined,keywords:[...post.tags,post.content],
  })),
 })),[posts,section]);
 return <ReadingGlassCard className="journal-card"><section className="notes-page journal-page" aria-labelledby="journal-title">
  <header className="reading-heading"><h1 id="journal-title">Journal</h1></header>
  <div className="journal-controls">
   <GlassTabs value={section} label="Post categories" panel="notes-results" onChange={chooseSection}
     options={[{value:'all',label:'All'},{value:'tech',label:'Tech'},{value:'life',label:'Life'}]} />
   <GlassSearch key={section} className="journal-search" layers={searchLayers} label="Search articles" placeholder="Search articles"
     limit={6} optics={searchOptics} onAction={item=>location.assign('/posts/'+item.value)} />
  </div>
  <div className="notes-list" id="notes-results" role="tabpanel" aria-labelledby={'notes-results-'+section} aria-live="polite" tabIndex={0}>{filtered.slice(0,limit).map(post=><ArticleRow key={post.slug} post={post}/>)}</div>
  {filtered.length>limit&&<GlassButton className="notes-more" aria-controls="notes-results" onClick={()=>setLimit(value=>value+5)}>Show more</GlassButton>}
 </section></ReadingGlassCard>;
}
