'use client';
import {useEffect,useMemo,useState} from 'react';
import {Braces, Coffee} from 'lucide-react';
import type {Post} from '@/lib/types';
import {journalSection, postSection, type JournalSection} from '@/lib/post-section';
import {ArticleRow} from './article-row';
import {GlassButton, GlassTabs} from './glass-controls';
import {GlassCard} from './vendor/liquid-glass/glass-card';
import {GlassSearch, type GlassSearchLayer} from './vendor/liquid-glass/glass-search';

const searchOptics = { borderWidth: 1, borderAlpha: 0.42, outlineAlpha: 0, outlineWidth: 0, shadow: 0.14, shadowFlush: false };

export function Journal({posts,initialSection='all'}:{posts:readonly Post[];initialSection?:JournalSection}){
 const [section,setSection]=useState(initialSection),[limit,setLimit]=useState(5);
 useEffect(()=>{
  const sync=()=>{setSection(journalSection(new URLSearchParams(location.search).getAll('category')));setLimit(5);};
  sync();window.addEventListener('popstate',sync);
  return()=>window.removeEventListener('popstate',sync);
 },[initialSection]);
 function chooseSection(value:string){setSection(journalSection(value));setLimit(5);const url=new URL(location.href);if(value==='all')url.searchParams.delete('category');else url.searchParams.set('category',value);history.pushState(null,'',url.pathname+url.search+url.hash);}
 const filtered=section==='all'?posts:posts.filter(post=>postSection(post)===section);
 const searchLayers=useMemo<GlassSearchLayer[]>(() => [
  {value:'tech',label:'Tech',icon:<Braces />},
  {value:'life',label:'Life',icon:<Coffee />},
 ].filter(layer=>section==='all'||layer.value===section).map(layer=>({
  ...layer,
  items: posts.filter(post=>postSection(post)===layer.value).map(post=>({
   value:post.slug,label:post.title,description:post.excerpt||undefined,keywords:[...post.tags,post.content],
  })),
 })),[posts,section]);
 return <GlassCard className="journal-card"><section className="notes-page journal-page" aria-labelledby="journal-title">
  <header className="reading-heading"><h1 id="journal-title">Journal</h1></header>
  <div className="journal-controls">
   <GlassTabs value={section} label="Post categories" panel="notes-results" onChange={chooseSection}
     options={[{value:'all',label:'All'},{value:'tech',label:'Tech'},{value:'life',label:'Life'}]} />
   <GlassSearch key={section} className="journal-search" layers={searchLayers} label="Search articles" placeholder="Search articles"
     limit={6} optics={searchOptics} onAction={item=>location.assign('/posts/'+item.value)} />
  </div>
  <div className="notes-list" id="notes-results" role="tabpanel" aria-labelledby={'notes-results-'+section} aria-live="polite" tabIndex={0}>{filtered.slice(0,limit).map(post=><ArticleRow key={post.slug} post={post}/>)}</div>
  {filtered.length>limit&&<GlassButton className="notes-more" aria-controls="notes-results" onClick={()=>setLimit(value=>value+5)}>Show more</GlassButton>}
 </section></GlassCard>;
}
