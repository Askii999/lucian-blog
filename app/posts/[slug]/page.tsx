import {getPost} from '@/lib/content';
import {notFound} from 'next/navigation';
import {getGiscusConfig} from '@/lib/giscus';
import {Reader} from '@/components/reader';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params,p=getPost(slug);return p?{title:p.title,description:p.excerpt||p.content.replace(/[#*`>]/g,'').slice(0,150),alternates:{canonical:'/posts/'+p.slug},openGraph:{title:p.title,description:p.excerpt,type:'article',publishedTime:p.date}}:{title:'Article not found'}}
export default async function PostPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params,p=getPost(slug);if(!p)notFound();return <Reader post={p} giscus={getGiscusConfig()}/>}
