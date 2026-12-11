import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join,dirname,basename,resolve} from 'node:path';
import test from 'node:test';
import {parsePost,loadPosts,loadFriends,loadSiteCopy} from '../lib/content-files.mjs';
const source=(extra='',body='正文')=>`---\ntitle: 示例\ndate: 2026-11-02\ncategory: tech\ntags: [Linux]\npublished: true\n${extra}---\n${body}`;
test('normal Markdown, links and fenced code remain plain content',()=>{const body='## 标题\n\n[链接](/blog)\n\n```js\nconst x = 1;\n```';assert.equal(parsePost(source('',body),'example').content,body);});
test('rejects traversal slugs, duplicate YAML keys, executable tags and invalid dates',()=>{
 assert.throws(()=>parsePost(source(),'../draft'));
 assert.throws(()=>parsePost(source('title: 覆盖\n'),'test'));
 assert.throws(()=>parsePost(source('excerpt: !!js/function "function(){}"\n'),'test'));
 assert.throws(()=>parsePost(source().replace('2026-11-02','2026-02-30'),'test'));
 assert.throws(()=>parsePost(source().replace('[Linux]','[Linux, Linux]'),'test'));
});
function fixture(run){const base=resolve(tmpdir()),dir=mkdtempSync(join(base,'lucian-content-'));try{return run(dir);}finally{assert.equal(dirname(dir),base);assert.ok(basename(dir).startsWith('lucian-content-'));rmSync(dir,{recursive:true,force:true});}}
test('drafts stay out of public lists but remain available for validation',()=>fixture(root=>{mkdirSync(join(root,'posts'));writeFileSync(join(root,'posts/public.md'),source());writeFileSync(join(root,'posts/draft.md'),source().replace('published: true','published: false'));assert.equal(loadPosts(root).length,1);assert.equal(loadPosts(root,true).length,2);}));
test('four-field friends support remote avatars and reject invalid or duplicate entries',()=>fixture(root=>{
 const content=join(root,'content'),pub=join(root,'public');mkdirSync(content);mkdirSync(join(pub,'images/friends'),{recursive:true});writeFileSync(join(pub,'images/friends/example.png'),Buffer.from([137,80,78,71,13,10,26,10]));
 const entry={name:'Example',avatar:'https://example.com/avatar.png',link:'https://example.com/',desc:'A site'};const path=join(content,'friends.json');
 const save=value=>writeFileSync(path,JSON.stringify(value));save([entry]);const loaded=loadFriends(content,pub);assert.deepEqual(loaded[0],entry);
 const withEmail={...entry,email:'hi+blog@example.com'};
 save([withEmail]);assert.deepEqual(loadFriends(content,pub)[0],withEmail);
 save([{...entry,email:'hi@example.com?bcc=other@example.com'}]);assert.throws(()=>loadFriends(content,pub),/Invalid friend email/);
 save([{...entry,avatar:'/images/friends/example.png'}]);assert.equal(loadFriends(content,pub).length,1);
 save([{...entry,link:'javascript:alert(1)'}]);assert.throws(()=>loadFriends(content,pub));
 save([{...entry,avatar:'javascript:alert(1)'}]);assert.throws(()=>loadFriends(content,pub));
 save([entry,entry]);assert.throws(()=>loadFriends(content,pub));
 save([{...entry,links:[{icon:'web',link:'https://example.com/'}]}]);assert.throws(()=>loadFriends(content,pub));
}));
test('Chinese and English articles each load from a single source file',()=>fixture(root=>{mkdirSync(join(root,'posts'));writeFileSync(join(root,'posts/chinese.md'),source('', '中文正文'));writeFileSync(join(root,'posts/english.md'),source().replace('title: 示例','title: English note').replace('正文','English body'));const posts=loadPosts(root);assert.equal(posts.length,2);assert.equal(posts.find(p=>p.slug==='chinese').content,'中文正文');assert.equal(posts.find(p=>p.slug==='english').content,'English body');assert.ok(posts.every(p=>!('english' in p)));}));

test('optional site-copy falls back only when absent, preserving validation for existing overrides',()=>fixture(root=>{
 assert.deepEqual(loadSiteCopy(root),{revision:0,entries:{}});
 const path=join(root,'site-copy.json');writeFileSync(path,JSON.stringify({revision:1,entries:{Greeting:{zh:'你好',en:'Hello'}}}));assert.equal(loadSiteCopy(root).entries.Greeting.zh,'你好');
 writeFileSync(path,'{broken');assert.throws(()=>loadSiteCopy(root));
}));

test('only Gregorian dates are accepted across month boundaries and leap years', () => {
 const months = [0, 1, 2, 4, 7, 12, 13];
 const days = [0, 1, 28, 29, 30, 31, 32];
 for (const year of [1899, 1900, 1996, 2000, 2023, 2024, 2100, 2400]) {
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const maximum = [0, 31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  for (const month of months) for (const day of days) {
   const date = [year, month, day].map(value => String(value).padStart(2, '0')).join('-');
   const markdown = source().replace('2026-11-02', date);
   if (month >= 1 && month <= 12 && day >= 1 && day <= maximum[month]) {
    assert.equal(parsePost(markdown, 'dates').date, date);
   } else {
    assert.throws(() => parsePost(markdown, 'dates'), /invalid calendar date/, date);
   }
  }
 }
});

test('one post source survives mixed languages, line endings and a BOM', () => {
 const lines = ['Original article', '中文正文和英文字词', 'Українська 🌿', '[link](/archives)'];
 for (const first of lines) for (const second of lines) for (const newline of ['\n', '\r\n']) {
  const body = first + '\n\n' + second;
  const markdown = source('', body + '\n').replaceAll('\n', newline);
  for (const bom of ['', '\uFEFF']) {
   const post = parsePost(bom + markdown, 'single-source');
   assert.equal(post.content, body);
   assert.equal(post.slug, 'single-source');
   assert.equal('english' in post, false);
  }
 }
});

test('optional site copy falls back for absence and validates every present override', () => fixture(root => {
 const path = join(root, 'site-copy.json');
 assert.deepEqual(loadSiteCopy(root), { revision: 0, entries: {} });
 for (const revision of [0, 1, 200]) for (const en of ['', 'Hello', '中文 and English']) {
  const document = { revision, entries: { label: { en, zh: '标签' } } };
  writeFileSync(path, JSON.stringify(document));
  assert.deepEqual(loadSiteCopy(root), document);
 }
 for (const document of [
  null,
  { revision: -1, entries: {} },
  { revision: 1.5, entries: {} },
  { revision: 1, entries: [] },
  { revision: 1, entries: { label: { en: 2 } } },
 ]) {
  writeFileSync(path, JSON.stringify(document));
  assert.throws(() => loadSiteCopy(root));
 }
}));

test('friend names and links are unique after case folding and URL normalization', () => fixture(root => {
 const path = join(root, 'friends.json');
 const avatar = 'https://avatar.example/site.png';
 const friend = { name: 'Lucid', avatar, link: 'https://www.example.com/', desc: 'A page' };
 for (const alias of ['lucid', 'LUCID', 'LuciD']) {
  writeFileSync(path, JSON.stringify([friend, { ...friend, name: alias, link: 'https://elsewhere.example/' }]));
  assert.throws(() => loadFriends(root), /Duplicate friend name/);
 }
 for (const alias of ['https://www.EXAMPLE.com', 'https://www.example.com:443/', 'https://www.example.com/.']) {
  writeFileSync(path, JSON.stringify([friend, { ...friend, name: 'Other', link: alias }]));
  assert.throws(() => loadFriends(root), /Duplicate friend link/);
 }
 const entries = [friend, { ...friend, name: 'Other', link: 'https://www.example.com/blog' }];
 writeFileSync(path, JSON.stringify(entries));
 assert.deepEqual(loadFriends(root), entries);
}));
