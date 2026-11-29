'use client';
import type {Post} from '@/lib/types';
import {useLanguage} from './language';
import {Markdown} from './markdown';
import {readingMinutes} from '@/lib/types';
import type {GiscusConfig} from '@/lib/giscus';
import {GithubComments} from './github-comments';
import {useEffect,useRef,useState} from 'react';
import {Check, List, Share2} from 'lucide-react';
import {copyText} from '@/lib/clipboard';
import {GlassButton} from './glass-controls';
import {GlassMenu, GlassMenuContent, GlassMenuItem, GlassMenuTrigger} from './vendor/liquid-glass/glass-menu';

export function Reader({post:source,giscus}:{post:Post;giscus:GiscusConfig|null}){
 const {language}=useLanguage(),post=source,en=language==='en';
 const article=useRef<HTMLElement>(null);
 const [headings,setHeadings]=useState<{id:string;label:string}[]>([]);
 const [shareStatus,setShareStatus]=useState<'idle'|'copied'|'failed'>('idle');
 useEffect(()=>{
  const sections=article.current?.querySelectorAll<HTMLElement>('h2[id], h3[id]');
  if(sections)setHeadings(Array.from(sections,heading=>({id:heading.id,label:heading.textContent||heading.id})));
 },[post.slug]);
 async function share(){
  try{await copyText(location.href);setShareStatus('copied');}
  catch{setShareStatus('failed');}
 }
 return <div className="container note-reader">
  <header className="note-title"><h1 className="text-center">{post.title}</h1>
   <div className="note-meta"><div className="note-meta-summary"><time className="num" dateTime={post.date}>{post.date.replaceAll('-','.')}</time><span><span className="num">{readingMinutes(post.content)}</span> {en?'min read':'分钟阅读'}</span></div>
   <div className="note-meta-tags">{source.tags.map(tag=><a className="glass-control" key={tag} href={'/tags?tag='+encodeURIComponent(tag.replace(/^#+\s*/, '').trim())}>{tag.replace(/^#+\s*/, '')}</a>)}</div></div>
  </header>
  <div className="note-content">
   <div className="note-tools">
    <span className="comment-state" role="status">{shareStatus==='copied'?(en?'Link copied':'链接已复制'):shareStatus==='failed'?(en?'Copy the URL from the address bar.':'请从地址栏复制链接。'):''}</span>
    <div className="note-actions">
     {headings.length>1&&<GlassMenu><GlassMenuTrigger className="glass-control"><List size={17}/>{en?'Contents':'目录'}</GlassMenuTrigger><GlassMenuContent className="glass-menu" align="end">{headings.map((heading,index)=><GlassMenuItem key={heading.id+'-'+index} onSelect={()=>{location.hash=encodeURIComponent(heading.id);}}>{heading.label}</GlassMenuItem>)}</GlassMenuContent></GlassMenu>}
     <GlassButton className="glass-icon" aria-label={en?'Copy article link':'复制文章链接'} onClick={share}>{shareStatus==='copied'?<Check size={17}/>:<Share2 size={17}/>}</GlassButton>
    </div>
   </div>
   <article ref={article}><Markdown content={post.content} preserveSource/></article>
  </div>
  <GithubComments slug={post.slug} config={giscus}/>
 </div>;
}
