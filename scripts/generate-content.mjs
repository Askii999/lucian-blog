import { existsSync, readFileSync } from 'node:fs';
import { loadContent } from '../lib/content-files.mjs';
import { avatarSizes, avatarVariant } from './profile-avatar.mjs';
import { writeGenerated } from './write-generated.mjs';

const content = loadContent();
const avatarSrcSet = avatarSizes
  .filter(size => existsSync('public' + avatarVariant(size)))
  .map(size => avatarVariant(size) + ' ' + size / avatarSizes[0] + 'x')
  .join(', ');
const giscus = JSON.parse(readFileSync('content/giscus.json', 'utf8'));
writeGenerated('lib/generated/content.json', JSON.stringify({ ...content, avatarSrcSet, giscus }));
console.log('Content compiled for Workers.');
