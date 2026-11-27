import React from 'react';
import ReactMarkdown from 'react-markdown';
import { ExternalLink } from 'lucide-react';
import { CodeBlock } from './CodeBlock';
import { MathRenderer } from './MathRenderer';
import { cn } from '@/lib/utils';

export interface MarkdownRendererProps {
  /** The markdown text string to be parsed and formatted */
  content: string;
  /** Optional custom CSS classes for the container */
  className?: string;
  /** Whether the message is currently streaming in */
  isStreaming?: boolean;
}

/**
 * Preprocesses raw text to standardise mathematical LaTeX expressions for safe ReactMarkdown parsing.
 * Converts:
 * - $$ ... $$ or \[ ... \] into ```math block code blocks
 * - \( ... \) or $ ... $ into `$math:...` inline tokens
 */
function preprocessLaTeX(text: string): string {
  if (!text) return '';

  // Standardise block math $$ ... $$ -> ```math\n...\n```
  let processed = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, math) => {
    return `\n\n\`\`\`math\n${math.trim()}\n\`\`\`\n\n`;
  });

  // Standardise block math \[ ... \] -> ```math\n...\n```
  processed = processed.replace(/\\\[([\s\S]*?)\\\]/g, (_, math) => {
    return `\n\n\`\`\`math\n${math.trim()}\n\`\`\`\n\n`;
  });

  // Standardise inline math \( ... \) -> `$math:...`
  processed = processed.replace(/\\\(([\s\S]*?)\\\)/g, (_, math) => {
    return `\`$math:${math.trim()}\``;
  });

  // Standardise inline math $ ... $ (excluding numeric currency values)
  processed = processed.replace(/(^|[^\\])\$([^\$\n]+?)\$/g, (match, prefix, math) => {
    // Skip if it looks purely like price/currency (e.g. $50 or $10.99)
    if (/^\d+(\.\d+)?$/.test(math.trim())) {
      return match;
    }
    return `${prefix}\`$math:${math.trim()}\``;
  });

  return processed;
}

/**
 * Custom MarkdownRenderer component tailored for ABHYNEX Ai.
 * Supports syntax-highlighted code blocks, LaTeX KaTeX formulas, styled tables,
 * editorial typography, and safe target links.
 */
export function MarkdownRenderer({
  content,
  className,
  isStreaming = false,
}: MarkdownRendererProps) {
  const preparedContent = preprocessLaTeX(content || '');

  return (
    <div
      className={cn(
        'markdown-content w-full font-sans text-stone-800 dark:text-stone-200 leading-relaxed text-base',
        className
      )}
    >
      <ReactMarkdown
        components={{
          code({ className: codeClassName, children, ...props }: any) {
            const match = /language-(\w+)/.exec(codeClassName || '');
            const language = match ? match[1] : '';
            const contentString = String(children).replace(/\n$/, '');

            // Detect potential filename annotations in className like language-ts:app.ts
            let filename: string | undefined = undefined;
            if (codeClassName) {
              const fileMatch = codeClassName.match(/file=([^\s]+)/) || codeClassName.match(/title=([^\s]+)/);
              if (fileMatch) {
                filename = fileMatch[1].replace(/['"]/g, '');
              }
            }

            const isMultiline = contentString.includes('\n');
            const isInline = !match && !isMultiline;

            if (isInline) {
              if (contentString.startsWith('$math:')) {
                const mathExpr = contentString.slice(6);
                return <MathRenderer displayMode={false}>{mathExpr}</MathRenderer>;
              }
              return (
                <code
                  className="px-1.5 py-0.5 rounded text-xs font-mono bg-stone-200/60 dark:bg-stone-800 dark:text-amber-300 text-amber-900 border border-stone-300/40 dark:border-stone-700/50"
                  {...props}
                >
                  {children}
                </code>
              );
            }

            if (language === 'math' || language === 'latex') {
              return (
                <div className="my-4 overflow-x-auto py-1">
                  <MathRenderer displayMode={true}>{contentString}</MathRenderer>
                </div>
              );
            }

            return (
              <CodeBlock
                code={contentString}
                language={language || 'text'}
                filename={filename}
              />
            );
          },

          p({ children }: any) {
            return (
              <p className="mb-4 leading-relaxed text-stone-800 dark:text-stone-200 font-sans last:mb-0">
                {children}
              </p>
            );
          },

          h1({ children }: any) {
            return (
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-stone-50 mt-8 mb-4 tracking-tight border-b border-stone-200 dark:border-stone-800 pb-2">
                {children}
              </h1>
            );
          },

          h2({ children }: any) {
            return (
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-900 dark:text-stone-100 mt-6 mb-3 tracking-tight">
                {children}
              </h2>
            );
          },

          h3({ children }: any) {
            return (
              <h3 className="text-lg sm:text-xl font-serif font-semibold text-stone-900 dark:text-stone-200 mt-5 mb-2">
                {children}
              </h3>
            );
          },

          h4({ children }: any) {
            return (
              <h4 className="text-base font-semibold text-stone-800 dark:text-stone-200 mt-4 mb-2">
                {children}
              </h4>
            );
          },

          h5({ children }: any) {
            return (
              <h5 className="text-sm font-semibold text-stone-800 dark:text-stone-300 mt-3 mb-1 uppercase tracking-wider">
                {children}
              </h5>
            );
          },

          h6({ children }: any) {
            return (
              <h6 className="text-xs font-semibold text-stone-600 dark:text-stone-400 mt-2 mb-1 uppercase tracking-wider">
                {children}
              </h6>
            );
          },

          ul({ children }: any) {
            return (
              <ul className="my-3 pl-6 list-disc space-y-1.5 text-stone-800 dark:text-stone-200">
                {children}
              </ul>
            );
          },

          ol({ children }: any) {
            return (
              <ol className="my-3 pl-6 list-decimal space-y-1.5 text-stone-800 dark:text-stone-200">
                {children}
              </ol>
            );
          },

          li({ children }: any) {
            return <li className="leading-relaxed">{children}</li>;
          },

          blockquote({ children }: any) {
            return (
              <blockquote className="my-4 border-l-4 border-terracotta-500 bg-terracotta-500/5 dark:bg-terracotta-500/10 pl-4 py-2.5 rounded-r text-stone-700 dark:text-stone-300 italic font-serif">
                {children}
              </blockquote>
            );
          },

          a({ href, children, ...props }: any) {
            const isExternal = href?.startsWith('http://') || href?.startsWith('https://');
            return (
              <a
                href={href}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                className="inline-flex items-center gap-0.5 text-terracotta-600 dark:text-terracotta-400 hover:underline font-medium decoration-terracotta-400/50 underline-offset-2 transition-colors"
                {...props}
              >
                {children}
                {isExternal && <ExternalLink className="inline-block w-3.5 h-3.5 ml-0.5 opacity-75" />}
              </a>
            );
          },

          table({ children }: any) {
            return (
              <div className="my-5 w-full overflow-x-auto rounded-xl border border-stone-200 dark:border-stone-800 shadow-sm bg-stone-50/50 dark:bg-stone-900/40">
                <table className="w-full text-left text-sm border-collapse">
                  {children}
                </table>
              </div>
            );
          },

          thead({ children }: any) {
            return (
              <thead className="bg-stone-100 dark:bg-stone-800/80 border-b border-stone-200 dark:border-stone-700/70 text-stone-900 dark:text-stone-100 font-semibold">
                {children}
              </thead>
            );
          },

          tbody({ children }: any) {
            return (
              <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                {children}
              </tbody>
            );
          },

          tr({ children }: any) {
            return (
              <tr className="hover:bg-stone-100/60 dark:hover:bg-stone-800/30 transition-colors">
                {children}
              </tr>
            );
          },

          th({ children }: any) {
            return (
              <th className="px-4 py-3 font-semibold text-xs uppercase tracking-wider text-stone-700 dark:text-stone-300">
                {children}
              </th>
            );
          },

          td({ children }: any) {
            return <td className="px-4 py-3 text-stone-800 dark:text-stone-200">{children}</td>;
          },

          hr() {
            return <hr className="my-6 border-t border-stone-200 dark:border-stone-800" />;
          },

          img({ src, alt }: any) {
            return (
              <img
                src={src}
                alt={alt || 'Image reference'}
                loading="lazy"
                className="my-4 max-w-full rounded-lg border border-stone-200 dark:border-stone-800 shadow-sm h-auto"
              />
            );
          },
        }}
      >
        {preparedContent}
      </ReactMarkdown>

      {isStreaming && (
        <span
          className="inline-block w-2 h-4 ml-1 translate-y-0.5 bg-terracotta-500 animate-pulse rounded-sm"
          aria-hidden="true"
        />
      )}
    </div>
  );
}
