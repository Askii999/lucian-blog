import { BlogContent } from '@/components/blog-content';
import { TagIndex } from '@/components/journal-index';
import { getPosts } from '@/lib/content';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Tags', alternates: { canonical: '/tags' } };

export default async function Tags({ searchParams }: { searchParams: Promise<{ tag?: string | string[] }> }) {
  const { tag } = await searchParams;
  const posts = getPosts();
  return <BlogContent posts={posts} view="tags"><TagIndex posts={posts} selectedTag={typeof tag === 'string' ? tag : ''} /></BlogContent>;
}
