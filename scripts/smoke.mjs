import assert from 'node:assert/strict';
import {loadPosts,loadFriends} from '../lib/content-files.mjs';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {resolve} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
const socket=createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));
const cwd=resolve('.'),root=process.env.SMOKE_URL||'http://127.0.0.1:'+port;
const child=process.env.SMOKE_URL?null:spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(port)],{cwd,stdio:['ignore','pipe','pipe']});
let log='';child?.stdout.on('data',d=>{log+=d;});child?.stderr.on('data',d=>{log+=d;});
async function read(path,headers){const response=await fetch(root+path,{headers,signal:AbortSignal.timeout(5000)});assert.equal(response.status,200,path);return response.text();}
try{
 let ready=false;for(let i=0;i<40;i++){try{const r=await fetch(root+'/',{signal:AbortSignal.timeout(1000)});if(r.ok){ready=true;break;}}catch{}await wait(200);}assert.ok(ready,log);
 for(const path of ['/','/blog','/archives','/tags','/explore','/links','/about']){const html=await read(path);assert.ok(html.includes('glass-site')&&html.includes('site-toolbar')&&html.includes('storm-light-field'),path);assert.ok(!html.includes('filing-placeholder'),path);}
 const posts=loadPosts(resolve(cwd,'content')),expected=posts,friends=loadFriends(resolve(cwd,'content'),resolve(cwd,'public'));
 for(const p of posts){const html=await read('/posts/'+p.slug);assert.ok(html.includes('data-comments-provider="giscus"'));assert.ok(html.includes('note-content'));}
 for(const [category,label]of [['tech','Tech'],['life','Life']]){
  const active=(await read('/blog?category='+category)).match(/<button[^>]*role="tab"[^>]*aria-selected="true"[^>]*>[\s\S]*?<\/button>/)?.[0];
  assert.ok(active?.includes('>'+label+'<'),category);
 }
 const journal=await read('/blog');
 for(const marker of ['role="switch"','role="tablist"','role="tabpanel"','author-card','journal-card','journal-search','Search articles'])assert.ok(journal.includes(marker),marker);
 assert.ok(!journal.includes('author-backdrop'));
 assert.ok(!journal.includes('Notes on technology and life'));
 const links=await read('/links');for(const friend of friends){assert.ok(links.includes(friend.avatar));if(friend.avatar.startsWith('/'))assert.equal((await fetch(root+friend.avatar)).status,200);}
 assert.equal((links.match(/<a class="neighbour-main"/g)||[]).length,friends.length);
 for(const marker of ['action-node','node-trigger','node-email','node-web'])assert.ok(!links.includes(marker),marker);
 const about=await read('/about');assert.match(about,/<div data-glass-host="[^"]*" class="[^"]*\babout-writing\b/);assert.match(about,/<section class="about-prose" lang="zh-CN"/);
 for(const language of ['en','zh-Hant','zh'])assert.ok((await read('/about',{cookie:'still-language='+language})).includes('<html data-theme="light" lang="en-US"'));
 const explore=await read('/explore');for(const element of ['wire-reading','wire-markdown','wire-palette'])assert.ok(explore.includes(element),element);
 for(const element of ['swipe-carousel','gallery-stage','photo-lens'])assert.ok(!explore.includes(element),element);
 const home=await read('/');for(const marker of ['storm-light-field','toolbar-lens','hero-signature','liq-sw','CC BY-NC-SA 4.0 License','Slide to explore','data-stage="confirm"'])assert.ok(home.includes(marker),marker);
 assert.doesNotMatch(journal, /<div class="opening-experience"/);
 assert.match(await read('/',{cookie:'still-theme=dark'}),/<html data-theme="dark"/);
 for(const marker of ['ascii-wake','home-recent','home-explore','locale-trigger'])assert.ok(!home.includes(marker),marker);
 const homeNav=home.match(/<nav[^>]*class="toolbar-navigation[^"]*"[^>]*>([\s\S]*?)<\/nav>/)?.[1]??'';
 assert.equal((homeNav.match(/data-glass-option=/g)||[]).length,5);
 assert.equal((homeNav.match(/data-glass-highlight=/g)||[]).length,1);
 assert.match(homeNav,/<a[^>]*href="\/"[^>]*aria-current="page"/);
 assert.ok((await read('/feed.xml')).includes('<rss'));const sitemap=await read('/sitemap.xml');assert.ok(sitemap.includes('https://lucian.me.uk/'));for(const post of expected)assert.ok(sitemap.includes('/posts/'+post.slug));
 for(const path of ['/images/lucian-profile-cutout.png','/fonts/coral/general-sans-400.woff2','/fonts/caveat/caveat.ttf'])assert.equal((await fetch(root+path)).status,200,path);
 for(const path of ['/admin','/night-flight','/api/admin','/api/comments','/api/posts','/api/site-copy'])assert.equal((await fetch(root+path)).status,404,path);
 console.log('Smoke passed: Workers content, all routes/locales, categories, three blocks, Giscus mount, fonts/images, retired endpoints removed.');
}finally{if(child){child.kill();await Promise.race([new Promise(r=>child.once('exit',r)),wait(2000)]);}}
process.exit(0);
