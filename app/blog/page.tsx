import { BlogContent } from '@/components/blog-content';
import { Journal } from '@/components/journal';
import { getPosts } from '@/lib/content';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Journal', alternates: { canonical: '/blog' } };

export default function Blog() {
  const posts = getPosts();
  return (
    <BlogContent posts={posts} view="journal">
      <Journal posts={posts} />
    </BlogContent>
  );
}
