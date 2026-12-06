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
    <div className="my-4 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#000000] overflow-hidden max-w-full shadow-[0_12px_30px_-18px_rgba(34,211,238,0.22)]">
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200 dark:border-white/[0.08] bg-white/70 dark:bg-[#07090F]">
        <span className="text-xs font-mono text-blue-600 dark:text-cyan-400 lowercase">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 min-h-[32px] px-2.5 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-cyan-500 dark:hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-cyan-400" />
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
          <code className="text-[#0F172A] dark:text-[#F4F7FB]">{code}</code>
        )}
      </pre>
    </div>
  );
}

export function MarkdownRenderer({ content }: { content: string }) {
  return (
    <div className="novyx-prose text-[#0F172A] dark:text-[#F4F7FB] break-words">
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
                className="text-blue-600 dark:text-cyan-400 underline underline-offset-2 hover:opacity-80"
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
                className="px-1.5 py-0.5 rounded-md bg-blue-500/10 dark:bg-cyan-500/12 border border-blue-500/20 dark:border-cyan-400/25 text-blue-700 dark:text-cyan-300 font-mono text-[0.85em]"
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
              <div className="my-4 overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/12 pure-black-surface max-w-full">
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
