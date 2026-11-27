import {getLanguage} from '@/lib/locale';
import {getFriends} from '@/lib/content';
import {ArrowUpRight} from 'lucide-react';
export const dynamic='force-dynamic';
export const metadata={title:'友链',alternates:{canonical:'/links'}};
export default async function Links(){
 const language=await getLanguage(),en=language==='en',hant=language==='zh-Hant',friends=getFriends();
 return <section className="container neighbours-page">
  <header className="reading-heading"><h1>{en?'Neighbours':hant?'鄰居':'邻居'}</h1><p>{en?'Leave a message and say hello.':hant?'歡迎留言交友。':'欢迎留言交友。'}</p></header>
  <div className="neighbour-grid">{friends.map(friend=><article className="neighbour-card stock neighbour-linked" key={friend.link}>
   <a className="neighbour-main" href={friend.link} target="_blank" rel="noopener noreferrer"><span className="neighbour-avatar has-image" aria-hidden="true"><img src={friend.avatar} width="80" height="80" alt="" loading="lazy" referrerPolicy="no-referrer"/></span><div className="neighbour-copy"><h2>{friend.name}</h2><p>{friend.desc}</p></div><ArrowUpRight size={16} aria-hidden="true"/></a>
  </article>)}{Array.from({length:Math.max(0,3-friends.length)},(_,index)=><article className="neighbour-card stock" key={'reserved-'+index}><div className="neighbour-main"><span className="neighbour-avatar" aria-hidden="true"/><div className="neighbour-copy"><h2>{en?'Reserved link':hant?'預留友鏈':'预留友链'}</h2></div></div></article>)}</div>
 </section>;
}
