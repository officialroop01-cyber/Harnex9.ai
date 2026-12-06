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
    <div className="my-4 rounded-2xl border border-[#E1E3E1] dark:border-[#2B2D30] bg-[#F0F4F9] dark:bg-[#1E1F20] overflow-hidden max-w-full">
      <div className="flex items-center justify-between px-4 py-2 border-b border-[#E1E3E1] dark:border-[#2B2D30] bg-[#E9EEF6] dark:bg-[#282A2C]">
        <span className="text-xs font-mono text-[#444746] dark:text-[#C4C7C5] lowercase">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 min-h-[32px] px-2 rounded-lg text-xs font-medium text-[#444746] dark:text-[#C4C7C5] hover:text-[#1F1F1F] dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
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
          <code className="text-[#1F1F1F] dark:text-[#E3E3E3]">{code}</code>
        )}
      </pre>
    </div>
  );
}

export function MarkdownRenderer({ content }: { content: string }) {
  return (
    <div className="novyx-prose text-[#1F1F1F] dark:text-[#E3E3E3] break-words">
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
                className="text-[#0B57D0] dark:text-[#A8C7FA] underline underline-offset-2 hover:opacity-80"
              >
                {children}
              </a>
            );
          },
          code({ className, children, ...props }) {
            const match = /language-([a-zA-Z0-9_+-]+)/.exec(className || '');
            const text = String(children).replace(/\n$/, '');
            const isBlock = Boolean(match) || text.includes('\n');

            if (match?.[1] === 'novyx-visual') {
              return <VisualExplanationCard rawJson={text} />;
            }

            if (isBlock) {
              return <CodeBlock language={match?.[1]} code={text} />;
            }

            return (
              <code
                {...props}
                className="px-1.5 py-0.5 rounded-md bg-[#E9EEF6] dark:bg-[#282A2C] text-[#1F1F1F] dark:text-[#E3E3E3] font-mono text-[0.85em]"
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
              <div className="my-4 overflow-x-auto rounded-2xl border border-[#E1E3E1] dark:border-[#2B2D30] max-w-full">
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
