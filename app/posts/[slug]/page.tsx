import { notFound } from 'next/navigation';
import { Reader } from '@/components/reader';
import { getPost } from '@/lib/content';
import { getGiscusConfig } from '@/lib/giscus';
import bodies from '@/lib/generated/bodies.json';

const markdown: Readonly<Record<string, string>> = bodies;

export const dynamic = 'force-dynamic';
type PostPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PostPageProps) {
  const post = getPost((await params).slug)?.post;
  if (!post) return { title: 'Article not found' };
  const description = post.excerpt;
  return {
    title: post.title,
    description,
    alternates: { canonical: '/posts/' + post.slug },
    openGraph: { title: post.title, description, type: 'article', publishedTime: post.date },
  };
}

export default async function PostPage({ params }: PostPageProps) {
  const entry = getPost((await params).slug);
  if (!entry) notFound();
  return <Reader {...entry} content={markdown[entry.post.slug]} giscus={getGiscusConfig()} />;
}
