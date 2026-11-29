'use client';
import { Children, isValidElement, useState, type ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Copy, Check } from 'lucide-react';
import { copyText } from '@/lib/clipboard';
import { useLanguage } from './language';
import { traditionalMarkdown } from '@/lib/traditional';
import { GlassButton } from './glass-controls';
function CodeBlock({ children }: any) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  return (
    <div className="code-wrap">
      <GlassButton className="glass-icon"
        aria-label={t('复制代码')}
        onClick={async (e) => {
          const code =
            e.currentTarget.parentElement?.querySelector('pre')?.textContent ||
            '';
          try {
            await copyText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          } catch {
            setCopied(false);
          }
        }}
      >
        {copied ? <Check size={15} /> : <Copy size={15} />}
      </GlassButton>
      <pre>{children}</pre>
    </div>
  );
}
export function headingId(text: string) {
  return (
    'section-' +
    text
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
  );
}

function headingText(children: ReactNode): string {
  return Children.toArray(children).map(child => {
    if (isValidElement<{ children?: ReactNode }>(child)) return headingText(child.props.children);
    return typeof child === 'string' || typeof child === 'number' ? String(child) : '';
  }).join('');
}

const markdownHeadings: Components = {};
for (const Heading of ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const) {
  markdownHeadings[Heading] = ({ children }) => {
    return <Heading id={headingId(headingText(children))}>{children}</Heading>;
  };
}

export function Markdown({ content, preserveSource=false }: { content: string; preserveSource?:boolean }) {
  const { language } = useLanguage();
  return (
    <div className="prose">
      <ReactMarkdown
        remarkPlugins={!preserveSource && language === 'zh-Hant' ? [remarkGfm, traditionalMarkdown] : [remarkGfm]}
        components={{
          ...markdownHeadings,
          pre: CodeBlock,
          a: ({ href, children }) => (
            <a
              href={href}
              target={href?.startsWith('http') ? '_blank' : undefined}
              rel="noopener noreferrer"
            >
              {children}
            </a>
          ),
          img: ({src,alt}) => <img src={src} alt={alt||''} loading="lazy" draggable={false}/>,
          table: ({ children }) => (
            <div className="table-scroll">
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
