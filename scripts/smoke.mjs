import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadPosts,loadFriends} from '../lib/content-files.mjs';
import {siteOrigin,publicPages} from '../lib/feed.ts';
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
 for (const path of publicPages) {
  const html = await read(path);
  assert.ok(html.includes('glass-site') && html.includes('site-toolbar'), path);
  assert.ok(html.includes('data-wallpaper="' + (path === '/' ? 'home' : 'reading') + '"'), path);
  for (const image of ['reading-wallpaper-light.webp', 'reading-wallpaper.webp']) assert.ok(html.includes(image), path);
  assert.match(html, /<button(?=[^>]*role="switch")(?=[^>]*data-glass-host)(?=[^>]*aria-label="Dark appearance")[^>]*>/);
  if (path !== '/') assert.ok(html.includes('class="landscape-toggle"'), path);
  assert.ok(!html.includes('filing-placeholder'), path);
 }
 const allPosts=loadPosts(resolve(cwd,'content'),true);
 const posts=allPosts.filter(post=>post.published);
 const snapshot = JSON.parse(readFileSync(resolve(cwd, 'lib/generated/content.json'), 'utf8'));
 assert.deepEqual(snapshot.posts.map(entry => entry.slug), posts.map(post => post.slug));
 assert.ok(snapshot.posts.every(entry => !('content' in entry)));
 const searchIndex = JSON.parse(readFileSync(resolve(cwd, 'lib/generated/bodies.json'), 'utf8'));
 assert.deepEqual(searchIndex, Object.fromEntries(posts.map(post => [post.slug, post.content])));
 const friends=loadFriends(resolve(cwd,'content'),resolve(cwd,'public'));
 for(const post of allPosts){
  const response=await fetch(root+'/posts/'+post.slug);
  assert.equal(response.status,post.published?200:404,post.slug);
  if(post.published){
   const html=await response.text();
   assert.ok(html.includes('data-comments-provider="giscus"')&&html.includes('note-content'),post.slug);
   const nav = html.match(/<nav class="article-navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? '';
   const index = posts.indexOf(post);
   const neighbours = [posts[index - 1], posts[index + 1]].filter(Boolean);
   assert.deepEqual(Array.from(nav.matchAll(/href="\/posts\/([^"]+)"/g), match => match[1]), neighbours.map(p => p.slug));
  }
 }
 for(const [query,label] of [
  ['', 'All'], ['?category=tech', 'Tech'], ['?category=life', 'Life'],
  ['?category=%74ech', 'Tech'], ['?category=unknown', 'All'],
  ['?category=tech&category=life', 'All'], ['?category=life&category=life', 'All'],
 ]){
  const active=(await read('/blog'+query)).match(/<button[^>]*role="tab"[^>]*aria-selected="true"[^>]*>[\s\S]*?<\/button>/g);
  assert.equal(active?.length,1,query);
  assert.ok(active[0].includes('>'+label+'<'),query);
 }
 const journal=await read('/blog');
 for (const draft of allPosts.filter(post => !post.published)) {
  assert.ok(!journal.includes('/posts/' + draft.slug + '"'), draft.slug);
 }
 for(const marker of ['role="switch"','role="tablist"','role="tabpanel"','author-card','journal-card','journal-search','Search articles'])assert.ok(journal.includes(marker),marker);
 assert.match(journal,/<div data-glass-host="[^"]*" class="[^"]*\bauthor-card\b/);
 assert.match(journal,/<div data-glass-host="[^"]*" class="[^"]*\bjournal-card\b/);
 for(const path of ['/images/reading-wallpaper-light.webp','/images/reading-wallpaper.webp','/images/seaside-room-light.webp','/images/seaside-room.webp']){
  const wallpaper=await fetch(root+path);
  assert.equal(wallpaper.status,200,path);
  assert.match(wallpaper.headers.get('content-type'),/^image\/webp\b/);
 }
 assert.ok(!journal.includes('author-backdrop'));
 assert.ok(!journal.includes('Notes on technology and life'));
 const links=await read('/links');for(const friend of friends){assert.ok(links.includes(friend.avatar));if(friend.avatar.startsWith('/'))assert.equal((await fetch(root+friend.avatar)).status,200);}
 assert.equal((links.match(/<a class="neighbour-main"/g)||[]).length,friends.length);
 for(const marker of ['action-node','node-trigger','node-email','node-web'])assert.ok(!links.includes(marker),marker);
 const about = await read('/about');
 assert.match(about, /<div data-glass-host="[^"]*" class="[^"]*\babout-writing\b/);
 assert.match(about, /<section class="about-prose" lang="zh-CN"/);
 assert.doesNotMatch(about, /wall-board|board-paper|<dialog id="about-reader"/);
 assert.ok(journal.includes('aria-label="Play ocean animation"'));
 for(const language of ['en','zh-Hant','zh'])assert.ok((await read('/about',{cookie:'still-language='+language})).includes('<html data-theme="light" lang="en-US"'));
 const explore=await read('/explore');for(const element of ['wire-reading','wire-markdown','wire-palette'])assert.ok(explore.includes(element),element);
 assert.equal((explore.match(/<button[^>]*class="experiment-block-art"/g) ?? []).length, 3);
 for(const element of ['swipe-carousel','gallery-stage','photo-lens'])assert.ok(!explore.includes(element),element);
 assert.match(about, /<section[^>]+about-prose[^>]+tabindex="0"[^>]+aria-labelledby="about-heading"/i);
 assert.doesNotMatch(about, /信箱与索引|Mail and index/);
 const home=await read('/');for(const marker of ['hero-journal','hero-signature','theme-switch','CC BY-NC-SA 4.0 License','opening-cue">DIVE IN','data-stage="idle"','Skip intro'])assert.ok(home.includes(marker),marker);
 assert.match(home, /<title>Lucian(?:&#x27;|&#39;|')s Journal<\/title>/);
 assert.doesNotMatch(home, /favicon\.svg/);
 const greeting = home.match(/<h1\b[^>]*id="welcome-title"[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '';
 assert.equal((greeting.match(/<path\b[^>]*pathLength="1"/gi) ?? []).length,21);
 assert.match(home, /class="opening-skip opening-music"/);
 assert.match(journal, /\bmusic-trigger\b/);
 const score = await fetch(root+'/audio/just-a-little.mp3');
 assert.equal(score.status, 200);
 assert.match(score.headers.get('content-type'), /^audio\/mpeg\b/);
 assert.ok((await score.arrayBuffer()).byteLength > 1000000);
 assert.match(greeting, /<svg class="hero-signature"/);
 assert.doesNotMatch(home,/Slide to explore|slide-confirm/);
 assert.doesNotMatch(home, /<button\b[^>]*\bautofocus\b/i);
 assert.equal((home.match(/<button[^>]*class="[^"]*\bopening-start\b/g) ?? []).length,1);
 assert.doesNotMatch(home, /opening-action/);
 assert.match(home, /<a(?=[^>]*hero-journal)(?=[^>]*data-glass-host)(?=[^>]*href="\/blog")[^>]*>/);
 assert.doesNotMatch(journal, /<div class="opening-experience"/);
 const night = await read('/', { cookie: 'still-theme=dark' });
 assert.match(night, /<html data-theme="dark"/);
 for (const [html, state] of [[home, 'false'], [night, 'true']]) {
  const toggle = html.match(/<button[^>]*role="switch"[^>]*>/)?.[0];
  assert.ok(toggle?.includes('aria-checked="' + state + '"'), state);
 }
 for(const marker of ['ascii-wake','home-recent','home-explore','locale-trigger'])assert.ok(!home.includes(marker),marker);
 const headerPages = [['/', home], ['/blog', journal], ['/explore', explore], ['/links', links], ['/about', about]];
 for (const [path, html] of headerPages) {
  assert.doesNotMatch(html, /data-blur[=-]|class="blur-letter"/, path);
  if (path !== '/') assert.doesNotMatch(html, /class="hero-signature"/, path);
  const nav = html.match(/<nav[^>]*aria-label="Main navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? '';
  assert.equal((nav.match(/<canvas\b/g) ?? []).length, 1, path);
  assert.equal((nav.match(/data-glass-highlight=/g) ?? []).length, 1, path);
  const options = Array.from(nav.matchAll(/<a\b[^>]*data-glass-option=""[^>]*>/g), ([tag]) => ({
   href: tag.match(/\bhref="([^"]+)"/)?.[1],
   current: tag.includes('aria-current="page"'),
  }));
  assert.deepEqual(options, headerPages.map(([href]) => ({ href, current: path === href })), path);
 }
 const feed=await read('/feed.xml');
 const sitemap=await read('/sitemap.xml');
 const expected=posts.map(post=>siteOrigin+'/posts/'+post.slug);
 assert.deepEqual(Array.from(feed.matchAll(/<guid isPermaLink="true">([^<]+)<\/guid>/g),match=>match[1]),expected);
 assert.deepEqual(Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g),match=>match[1]),[
  ...publicPages.map(path=>siteOrigin+path),...expected,
 ]);
 assert.match(feed, /&lt;!-- feedId:1369752895796167558 userId:1359627956127800983 --&gt;/);
 assert.ok((await read('/robots.txt')).includes('Sitemap: '+siteOrigin+'/sitemap.xml'));
 for(const [path,destination] of [['/archive','/archives'],['/projects','/explore#experiments'],['/blog/tech','/blog'],['/blog/life','/blog']]){
  const response=await fetch(root+path,{redirect:'manual'});
  assert.ok([307,308].includes(response.status),path);
  assert.equal(new URL(response.headers.get('location'),root).href,root+destination,path);
 }
 assert.ok((await read('/link')).includes('neighbours-page'));
 for(const path of journal.match(/\/images\/lucian-profile-cutout-\d+\.webp/g)??[]){
  const response=await fetch(root+path);
  assert.equal(response.status,200,path);
  assert.match(response.headers.get('content-type'),/^image\/webp\b/);
 }
 for(const path of ['/images/lucian-profile-cutout.png','/fonts/coral/general-sans-400.woff2'])assert.equal((await fetch(root+path)).status,200,path);
 for(const path of ['/admin','/night-flight','/api/admin','/api/comments','/api/posts','/api/site-copy'])assert.equal((await fetch(root+path)).status,404,path);
 for(const path of ['/api/admin','/api/comments','/api/posts','/api/site-copy'])assert.equal((await fetch(root+path,{method:'POST'})).status,404,path);
 console.log('Smoke passed: Workers routes, published content, locale and category rules, Giscus, assets, RSS and sitemap.');
}finally{if(child){child.kill();await Promise.race([new Promise(r=>child.once('exit',r)),wait(2000)]);}}
process.exit(0);
