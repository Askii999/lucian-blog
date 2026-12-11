import { BlogContent } from '@/components/blog-content';
import { ArchiveTimeline } from '@/components/journal-index';
import { getPosts } from '@/lib/content';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Archives', alternates: { canonical: '/archives' } };

export default function Archives() {
  const posts = getPosts();
  return <BlogContent posts={posts} view="archives"><ArchiveTimeline posts={posts} /></BlogContent>;
}
