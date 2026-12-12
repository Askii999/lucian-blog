import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { indexPosts } from '../lib/content-index.ts';
import { renderFeed, renderSitemap, xmlText } from '../lib/feed.ts';
import { articleIntro, compileJournal, journalEntry } from '../scripts/compile-journal.mjs';
import { cleanTag, collectTags, groupArchive, postTags } from '../lib/journal-index.ts';
import { assignHeadingIds, headingIds } from '../lib/markdown-headings.ts';
import {
  advanceOpening, tunnelEntranceZ, tunnelFlight, tunnelFlightDuration, tunnelMouthZ,
  tunnelBandWidth, tunnelColor, tunnelParticles, tunnelSpecks,
} from '../lib/opening-tunnel-motion.ts';
import { journalSection, postSection } from '../lib/post-section.ts';
import { copyText } from '../lib/site-copy.ts';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { landscapeStyle } from '../lib/landscape.ts';
import { openingSessionKey, themeBootstrap } from '../lib/theme-bootstrap.ts';

function sample(seed) {
  return max => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 2 ** 32 * max);
  };
}

function postsFor(seed) {
  const next = sample(Math.imul(seed, 0x9E3779B1));
  return Array.from({ length: next(30) }, (_, index) => ({
    slug: 'note-' + (index + 1),
    title: '正文 & «' + index + '»',
    excerpt: '<text> & emoji 🌿',
    category: next(2) ? '技术手记' : '生活切片',
    tags: ['#Linux', ' # Linux', '# #开发', 'C++', '###', '生活'].filter(() => next(2)),
    date: String(2024 + next(3)) + '-' + ['01', '02', '03', '11'][next(4)] + '-01',
    content: 'Markdown ' + index,
    published: Boolean(next(2)),
  }));
}

test('lists, exact slug lookups, archives, RSS and sitemap agree on publication', () => {
  for (let seed = 1; seed <= 160; seed++) {
    const posts = postsFor(seed);
    const journal = compileJournal(posts);
    const { getPost, getPosts } = indexPosts(journal.entries);
    const published = posts.filter(post => post.published);
    assert.deepEqual(getPosts().map(p => p.slug), published.map(p => p.slug));
    assert.deepEqual(journal.bodies, Object.fromEntries(published.map(p => [p.slug, p.content])));
    assert.ok(getPosts().every(entry => !('content' in entry)));
    for (const [index, post] of published.entries()) {
      const item = getPost(post.slug);
      assert.equal(item.newer?.slug, published[index - 1]?.slug);
      assert.equal(item.older?.slug, published[index + 1]?.slug);
    }
    assert.equal(getPost('missing'), undefined);
    for (const post of posts) {
      assert.deepEqual(getPost(post.slug)?.post, post.published ? journalEntry(post) : undefined);
      assert.equal(postSection(post), post.category === '技术手记' ? 'tech' : 'life');
    }

    const archive = groupArchive(getPosts());
    const entries = archive.flatMap(({ year, months }) => months.flatMap(({ month, posts }) => {
      assert.ok(posts.every(post => post.date.startsWith(year + '-' + month + '-')));
      return posts;
    }));
    assert.deepEqual(new Set(entries), new Set(getPosts()));
    assert.equal(entries.length, published.length);
    for (let index = 1; index < entries.length; index++) {
      const previous = entries[index - 1], current = entries[index];
      assert.ok(previous.date > current.date || (
        previous.date === current.date && previous.slug.localeCompare(current.slug) < 0
      ));
    }

    const feed = renderFeed(getPosts(), { author: 'Lucian & friends', intro: '日记 <draft>' });
    const urls = published.map(post => 'https://lucian.me.uk/posts/' + post.slug);
    assert.deepEqual(Array.from(feed.matchAll(/<guid isPermaLink="true">([^<]+)<\/guid>/g), match => match[1]), urls);
    assert.ok(feed.includes('日记 &lt;draft&gt; &lt;!-- feedId:1369752895796167558 userId:1359627956127800983 --&gt;'));
    const sitemap = renderSitemap(getPosts());
    assert.deepEqual(Array.from(sitemap.matchAll(/<loc>([^<]+\/posts\/[^<]+)<\/loc>/g), match => match[1]), urls);
  }
});

test('tag normalization is idempotent and each note contributes at most one count per visible tag', () => {
  const names = ['', '#', '## #', '# # Linux', ' #语法 ', '\t#\u00A0开发', 'C++', 'C#', '🧪'];
  for (const left of names) for (const right of names) {
    const normalized = cleanTag(left + right);
    assert.equal(cleanTag(normalized), normalized);
    assert.equal(cleanTag(' # \t# ' + left + right), normalized);
    assert.equal(cleanTag(new URLSearchParams({ tag: normalized }).get('tag')), normalized);
  }
  for (let seed = 1; seed <= 160; seed++) {
    const posts = postsFor(seed);
    const tags = collectTags(posts);
    const names = new Set(posts.flatMap(post => postTags(post.tags)));
    assert.deepEqual(new Set(tags.map(tag => tag.name)), names);
    for (const tag of tags) {
      assert.equal(tag.count, posts.filter(post => post.tags.some(raw => cleanTag(raw) === tag.name)).length);
    }
  }
});

test('SSR and URL-based navigation share one category for missing, invalid, single and repeated values', () => {
  const inputs = ['', 'tech', 'life', 'all', 'Tech', ' 技术 ', 'tech&life'];
  const cases = [[], ...inputs.flatMap(first => [[first], ...inputs.map(second => [first, second])])];
  for (const values of cases) {
    const params = new URLSearchParams();
    for (const value of values) params.append('category', value);
    const ssr = values.length > 1 ? values : values[0];
    const expected = values.length === 1 && ['tech', 'life'].includes(values[0]) ? values[0] : 'all';
    assert.equal(journalSection(ssr), expected);
    assert.equal(journalSection(new URLSearchParams(params.toString()).getAll('category')), expected);
  }
});

test('heading IDs are distinct and first occurrences retain their original address', () => {
  assert.deepEqual(headingIds(['Intro', 'intro!', 'intro-2', 'INTRO']), [
    'section-intro', 'section-intro-', 'section-intro-2', 'section-intro-3',
  ]);
  const alphabet = ['Hello', 'HELLO', 'hello-2', '标题', ' 标题 ', '🧪'];
  function check(sequence) {
    const ids = headingIds(sequence);
    assert.equal(new Set(ids).size, sequence.length, JSON.stringify(sequence));
    const baseIds = sequence.map(text => headingIds([text])[0]);
    for (const baseId of baseIds) assert.equal(ids[baseIds.indexOf(baseId)], baseId);
    if (sequence.length < 5) for (const text of alphabet) check([...sequence, text]);
  }
  check([]);

  const heading = (tagName, children) => ({ type: 'element', tagName, properties: {}, children });
  const text = value => ({ type: 'text', value });
  const first = heading('h2', [text('See '), heading('strong', [text('中文')])]);
  const second = heading('h3', [text('See 中文')]);
  assignHeadingIds()({ type: 'root', children: [first, heading('blockquote', [second])] });
  assert.equal(first.properties.id, 'section-see-中文');
  assert.equal(second.properties.id, 'section-see-中文-2');
});

test('XML text preserves legal characters and quotes every delimiter', () => {
  const entities = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&#13;': '\r' };
  const decode = value => value.replace(/&(?:amp|lt|gt|quot|apos|#13);/g, entity => entities[entity]);
  const illegal = point => (point < 32 && ![9, 10, 13].includes(point))
    || (point >= 0xD800 && point <= 0xDFFF) || point === 0xFFFE || point === 0xFFFF;
  const points = [...Array.from({ length: 128 }, (_, index) => index), 0xD7FF, 0xD800, 0xDFFF, 0xE000, 0xFFFD, 0xFFFE, 0xFFFF, 0x10000, 0x1F33F, 0x10FFFF];
  for (const point of points) {
    const character = String.fromCodePoint(point);
    const encoded = xmlText('x' + character + ' &amp; ]]>');
    assert.doesNotMatch(encoded, /[<>"']|&(?!amp;|lt;|gt;|quot;|apos;|#13;)/);
    assert.equal(decode(encoded), 'x' + (illegal(point) ? '\uFFFD' : character) + ' &amp; ]]>');
  }
});

test('the tunnel aperture grows monotonically through the flight with finite perspective depth', () => {
  const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, actual + ' vs ' + expected);
  const entrance = tunnelEntranceZ - tunnelMouthZ;
  for (const aspect of [0.01, 0.24, 0.25, 0.33, 0.5, 0.9, 1, 1.5, 16 / 9, 3, 100]) {
    const arrival = 5.6 / Math.max(0.25, Math.min(aspect, 1));
    assert.equal(tunnelFlight(-1, aspect).opening, 0);
    close(tunnelFlight(0, aspect).depth, entrance);
    close(tunnelFlight(tunnelFlightDuration + 1, aspect).depth, arrival);
    let previous = tunnelFlight(0, aspect);
    for (let step = 1; step <= 1000; step++) {
      const flight = tunnelFlight(tunnelFlightDuration * step / 1000, aspect);
      assert.ok(flight.opening >= previous.opening - 1e-9 && flight.opening <= 1 + 1e-9);
      assert.ok(flight.depth >= arrival - 1e-9 && flight.depth <= previous.depth + 1e-9);
      previous = flight;
    }
  }
});

test('every opening transition is monotone and late events cannot reopen an entered page', () => {
  const stages = ['confirm', 'preview', 'tunnel', 'launch', 'entered'];
  const actions = ['confirm', 'begin', 'complete', 'enter'];
  stages.forEach((stage, index) => actions.forEach((action, event) => {
    const expected = action === 'enter' ? 'entered' : stages[index + Number(event === index)];
    assert.equal(advanceOpening(stage, action), expected, stage + ' + ' + action);
  }));
});

test('the wall fills every depth range while the color changes smoothly across bands', () => {
  const last = tunnelEntranceZ + 0.35;
  const span = last - tunnelMouthZ;
  const revolution = 2 * Math.PI;
  for (const seed of [3, 7, 23, 92]) {
    const next = sample(seed);
    const { positions, colors } = tunnelParticles(1200, 400, () => next(1000) / 1000);
    assert.equal(positions.length, 1600 * 3);
    assert.equal(colors.length, positions.length);
    const slices = new Set();
    for (let offset = 0; offset < positions.length; offset += 3) {
      const angle = positions[offset], depth = positions[offset + 1];
      assert.ok(angle >= 0 && angle <= revolution + 1e-6);
      assert.ok(depth >= tunnelMouthZ && depth <= last + 2e-6);
      assert.deepEqual(Array.from(colors.subarray(offset, offset + 3)), tunnelColor(depth));
      if (offset < 1200 * 3) slices.add(Math.floor(48 * (depth - tunnelMouthZ) / span));
    }
    for (let slice = 0; slice < 48; slice++) assert.ok(slices.has(slice), 'Empty depth slice ' + slice);
  }
  const colorAt = band => tunnelColor(tunnelMouthZ + band * tunnelBandWidth);
  assert.equal(new Set([0, 1, 2].map(band => colorAt(band).join(','))).size, 3);
  for (let band = 0; band <= 10; band++) {
    assert.deepEqual(colorAt(band), colorAt(band + 0.6));
    assert.deepEqual(colorAt(band + 0.999999999), colorAt(band + 1));
    assert.deepEqual(colorAt(band), colorAt(band + 3));
    const from = colorAt(band), to = colorAt(band + 1), mixed = colorAt(band + 0.82);
    assert.ok(mixed.every((channel, i) => Math.abs(2 * channel - from[i] - to[i]) <= 1));
  }
});

test('both landscape themes have distinct, lightweight images with the same framing', async () => {
  const ratios = [];
  const images = new Set();
  for (const key of ['--dawn', '--night']) {
    const source = landscapeStyle[key].match(/^url\("([^"]+)"\)$/)[1];
    const url = new URL(source, 'https://lucian.me.uk');
    const file = readFileSync('public' + url.pathname);
    assert.ok(file.length < 200_000, key);
    const { width, height, format } = await sharp(file).metadata();
    assert.equal(format, 'webp');
    assert.ok(width >= 1440 && height >= 810);
    ratios.push(width / height);
    images.add(url.pathname);
  }
  assert.equal(images.size, 2);
  assert.ok(Math.abs(ratios[0] - ratios[1]) < 0.005);
});

test('ambient specks cover the center, edges and corners with one sample per viewport cell', () => {
  for (const [columns, rows] of [[36, 24], [30, 20], [18, 30]]) {
    const next = sample(columns + rows);
    const positions = tunnelSpecks(columns, rows, () => next(1000) / 1000);
    assert.equal(positions.length, columns * rows * 3);
    for (let index = 0; index < columns * rows; index++) {
      const offset = index * 3;
      assert.equal(Math.floor(positions[offset] * columns), index % columns);
      assert.equal(Math.floor(positions[offset + 1] * rows), Math.floor(index / columns));
      assert.ok(positions[offset + 2] >= 0 && positions[offset + 2] < 1);
    }
  }
});

test('site copy uses own English overrides, including empty values, and preserves literal keys', () => {
  for (const value of ['', 'Custom label', 'English 中文', '©', '🚀']) {
    assert.equal(copyText('复制代码', { 复制代码: { en: value, zh: '替换' } }), value);
    assert.equal(copyText('复制代码', { 复制代码: { zh: value } }), 'Copy code');
  }
  for (const key of ['constructor', '__proto__', 'toString', 'unset']) {
    assert.equal(copyText(key, {}), key);
    assert.equal(copyText(key, JSON.parse(JSON.stringify({ [key]: { en: 'override' } }))), 'override');
  }
});

test('journal entries keep the published metadata and a bounded Unicode preview', () => {
  for (let length = 0; length <= 250; length++) {
    const paragraph = '🍃'.repeat(length);
    const note = { title: 'Title', content: '# Title\n\n' + paragraph + '\n\n', tags: ['#Art', 'Art'], excerpt: '' };
    const entry = journalEntry(note);
    assert.equal(entry.excerpt, length > 120 ? '🍃'.repeat(120) + '…' : paragraph);
    assert.equal('content' in entry, false);
    assert.deepEqual(entry.tags, ['Art']);
    assert.ok(entry.minutes >= 1);
    assert.equal(articleIntro({ ...note, excerpt: 'Custom summary' }), 'Custom summary');
  }
});

test('article previews skip fenced code and standalone images, and keep link text', () => {
  for (const fence of ['~~~', '```']) {
    const content = [
      '# Heading', '![image](cover.jpg)', fence + 'js\nconst a = 1;\n\nconst b = 2;\n' + fence,
      '**Start** with [x](https://example.org/x) and `a*b`.', 'Next paragraph.',
    ].join('\n\n');
    assert.equal(articleIntro({ content, excerpt: '' }), 'Start with x and a*b.');
  }
});

test('the intro respects the current session and motion choice before hydration', () => {
  for (const seen of [true, false]) {
    for (const still of [true, false]) for (const replay of [true, false]) {
      const document = { documentElement: { dataset: {} } };
      runInNewContext(themeBootstrap, {
        document, URLSearchParams, location: { pathname: '/', search: replay ? '?intro=1' : '' },
        sessionStorage: { getItem: key => key === openingSessionKey && seen ? '1' : null },
        localStorage: { getItem: key => key === 'still-motion' && still ? 'off' : null },
      });
      assert.equal('openingSeen' in document.documentElement.dataset, (seen && !replay) || still);
    }
  }
});

test('theme startup uses the server value unless there is a valid stored preference', () => {
  for (const server of ['light', 'dark']) {
    for (const stored of ['light', 'dark', 'unknown', '', null, undefined]) {
      const document = { documentElement: { dataset: { theme: server } } };
      runInNewContext(themeBootstrap, { document, localStorage: {
        getItem() {
          if (stored === undefined) throw Error('storage unavailable');
          return stored;
        },
      } });
      const expected = stored === 'light' || stored === 'dark' ? stored : server;
      assert.equal(document.documentElement.dataset.theme, expected);
      assert.match(document.cookie, new RegExp('^still-theme=' + expected + '; Path=/;'));
    }
  }
});
