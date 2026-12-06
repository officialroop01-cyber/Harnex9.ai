import React, { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import hljs from 'highlight.js';
import { Check, Copy } from 'lucide-react';
import { VisualExplanationCard } from './VisualExplanationCard';

function CodeBlock({
  language,
  code,
}: {
  language?: string;
  code: string;
}) {
  const [copied, setCopied] = useState(false);

  const highlightedHtml = useMemo(() => {
    try {
      if (language && hljs.getLanguage(language)) {
        return hljs.highlight(code, { language }).value;
      }
      return hljs.highlightAuto(code).value;
    } catch {
      return '';
    }
  }, [code, language]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="my-4 rounded-2xl border border-stone-300/80 dark:border-white/12 glass-panel overflow-hidden max-w-full">
      <div className="flex items-center justify-between px-4 py-2 border-b border-stone-300/70 dark:border-white/10 glass-surface">
        <span className="text-xs font-mono text-[#575D69] dark:text-[#9CA3AF] lowercase">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 min-h-[32px] px-2 rounded-lg text-xs font-medium text-[#575D69] dark:text-[#9CA3AF] hover:text-[#121417] dark:hover:text-[#F3F2EE] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#8C6D32] dark:text-[#D4B679]" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3.5 sm:p-4 overflow-x-auto text-[12.5px] sm:text-[13px] leading-relaxed font-mono">
        {highlightedHtml ? (
          <code
            className="hljs"
            dangerouslySetInnerHTML={{ __html: highlightedHtml }}
          />
        ) : (
          <code className="text-[#121417] dark:text-[#F3F2EE]">{code}</code>
        )}
      </pre>
    </div>
  );
}

export function MarkdownRenderer({ content }: { content: string }) {
  return (
    <div className="novyx-prose text-[#121417] dark:text-[#F3F2EE] break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a({ href, children }) {
            const safeHref =
              href && (href.startsWith('https://') || href.startsWith('http://'))
                ? href
                : undefined;
            return (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8C6D32] dark:text-[#D4B679] underline underline-offset-2 hover:opacity-80"
              >
                {children}
              </a>
            );
          },
          code({ className, children, ...props }) {
            const match = /language-([a-zA-Z0-9_+-]+)/.exec(className || '');
            const text = String(children).replace(/\n$/, '');
            const isBlock = Boolean(match) || text.includes('\n');

            if (match?.[1] === 'harnex-visual' || match?.[1] === 'novyx-visual') {
              return <VisualExplanationCard rawJson={text} />;
            }

            if (isBlock) {
              return <CodeBlock language={match?.[1]} code={text} />;
            }

            return (
              <code
                {...props}
                className="px-1.5 py-0.5 rounded-md bg-[#B5924C]/10 dark:bg-[#D4B679]/12 border border-[#B5924C]/25 dark:border-[#D4B679]/20 text-[#7A5D28] dark:text-[#E5D2A7] font-mono text-[0.85em]"
              >
                {children}
              </code>
            );
          },
          pre({ children }) {
            return <>{children}</>;
          },
          table({ children }) {
            return (
              <div className="my-4 overflow-x-auto rounded-2xl border border-stone-300/80 dark:border-white/12 glass-surface max-w-full">
                <table className="w-full">{children}</table>
              </div>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
