import { BlogContent } from '@/components/blog-content';
import { Journal } from '@/components/journal';
import { getPosts } from '@/lib/content';
import { journalSection } from '@/lib/post-section';

export const dynamic = 'force-dynamic';
export const metadata = { title: '手记' };

export default async function Blog({ searchParams }: { searchParams: Promise<{ category?: string | string[] }> }) {
  const { category } = await searchParams;
  const posts = getPosts();
  return <BlogContent posts={posts} view="journal"><Journal posts={posts} initialSection={journalSection(category)} /></BlogContent>;
}
