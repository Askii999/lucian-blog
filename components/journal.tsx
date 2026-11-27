'use client';
import {useEffect,useState} from 'react';
import {ArrowUpRight, Search} from 'lucide-react';
import type {Post} from '@/lib/types';
import {postSection} from '@/lib/post-section';
import {useLanguage} from './language';
import {GlassButton, GlassSegments} from './glass-controls';

export function ArticleRow({post:source}:{post:Post;index?:number}){
 const post=source;
 return <a className="note-entry" href={'/posts/'+post.slug}>
  <div className="entry-copy"><h2>{post.title}</h2>{post.tags.length>0&&<div className="note-tags">{post.tags.map(tag=><span key={tag}>{tag.replace(/^#+\s*/, '')}</span>)}</div>}</div>
  <span className="entry-tail"><time className="entry-date num" dateTime={post.date}>{post.date.replaceAll('-','.')}</time><ArrowUpRight size={17} aria-hidden="true" /></span>
 </a>;
}

export function Journal({posts,initialSection='all'}:{posts:Post[];initialSection?:string}){
 const {language}=useLanguage(),en=language==='en';
 const [query,setQuery]=useState(''),[section,setSection]=useState(initialSection),[limit,setLimit]=useState(5);
 useEffect(()=>{
  const sync=()=>{const value=new URLSearchParams(location.search).get('category');setSection(value==='tech'||value==='life'?value:'all');setLimit(5);};
  sync();window.addEventListener('popstate',sync);
  return()=>window.removeEventListener('popstate',sync);
 },[]);
 function chooseSection(value:string){setSection(value);setLimit(5);const url=new URL(location.href);if(value==='all')url.searchParams.delete('category');else url.searchParams.set('category',value);history.pushState(null,'',url.pathname+url.search+url.hash);}
 const filtered=[...posts].sort((a,b)=>b.date.localeCompare(a.date)).filter(post=>(section==='all'||postSection(post)===section)&&[post.title,post.content,...post.tags].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 return <section className="notes-page journal-page" aria-labelledby="journal-title">
  <header className="reading-heading"><h1 id="journal-title">{en?'Journal':'手记'}</h1></header>
  <div className="journal-controls">
   <GlassSegments value={section} label={en?'Post categories':'文章分类'} onChange={chooseSection}
     options={[{value:'all',label:en?'All':'全部'},{value:'tech',label:en?'Technology':'技术'},{value:'life',label:en?'Life':'生活'}]} />
   <label className="notes-search glass-input"><Search size={18} aria-hidden="true"/><input type="search" value={query} onChange={event=>{setQuery(event.target.value);setLimit(5);}} aria-label={en?'Search articles':'搜索文章'} placeholder={en?'Search articles':'搜索文章'}/></label>
  </div>
  <div className="notes-list" id="notes-results" aria-live="polite">{filtered.slice(0,limit).map(post=><ArticleRow key={post.slug} post={post}/>)}</div>
  {filtered.length>limit&&<GlassButton className="notes-more" aria-controls="notes-results" onClick={()=>setLimit(value=>value+5)}>{en?'Show more':'展开更多'}</GlassButton>}
 </section>;
}
