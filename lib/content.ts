import content from './generated/content.json';
import { indexPosts } from './content-index';
import type {Settings,Friend} from './types';
import type {CopyDocument} from './site-copy';
export const { getPosts, getPost } = indexPosts(content.posts);
export function getSettings():Settings{return content.settings as Settings;}
export function getSiteCopy():CopyDocument{return content.copy as CopyDocument;}
export function getFriends():Friend[]{return content.friends as Friend[];}
export const avatarSrcSet = content.avatarSrcSet;
