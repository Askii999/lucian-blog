import { existsSync, readFileSync } from 'node:fs';
import { compileJournal } from './compile-journal.mjs';
import { loadContent } from '../lib/content-files.mjs';
import { avatarSizes, avatarVariant } from './profile-avatar.mjs';
import { writeGenerated } from './write-generated.mjs';

const { posts, ...content } = loadContent();
const { entries, bodies } = compileJournal(posts);
const avatarSrcSet = avatarSizes
  .filter(size => existsSync('public' + avatarVariant(size)))
  .map(size => avatarVariant(size) + ' ' + size / avatarSizes[0] + 'x')
  .join(', ');
const giscus = JSON.parse(readFileSync('content/giscus.json', 'utf8'));
// Detail routes and on-demand search share the same published Markdown.
writeGenerated('lib/generated/bodies.json', JSON.stringify(bodies));
writeGenerated('lib/generated/content.json', JSON.stringify({ ...content, posts: entries, avatarSrcSet, giscus }));
console.log('Content compiled for Workers.');
