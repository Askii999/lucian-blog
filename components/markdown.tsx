import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { assignHeadingIds } from '@/lib/markdown-headings';
import { CodeCopy } from './code-copy';

const components: Components = {
  pre: ({ children }) => (
    <div className="code-wrap"><CodeCopy /><pre>{children}</pre></div>
  ),
  a: ({ href, children }) => (
    <a href={href} target={href?.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">{children}</a>
  ),
  img: ({ src, alt }) => <img src={src} alt={alt || ''} loading="lazy" draggable={false} />,
  table: ({ children }) => <div className="table-scroll"><table>{children}</table></div>,
};

export function Markdown({ content }: { content: string }) {
  return (
    <div className="prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[assignHeadingIds]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
