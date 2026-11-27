import React, { useState, useCallback, useEffect, useRef } from 'react';
import Prism from 'prismjs';
import { Copy, Check, Terminal, FileCode } from 'lucide-react';
import { cn } from '@/lib/utils';

// Import essential Prism language definitions
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-tsx';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-markdown';
import 'prismjs/components/prism-yaml';
import 'prismjs/components/prism-rust';
import 'prismjs/components/prism-go';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-kotlin';

export interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
  className?: string;
  showLineNumbers?: boolean;
}

/**
 * Normalizes language names to valid Prism language keys
 */
function normalizeLanguage(lang: string): string {
  if (!lang) return 'text';
  const lower = lang.toLowerCase().trim();
  const map: Record<string, string> = {
    js: 'javascript',
    ts: 'typescript',
    react: 'jsx',
    reactjs: 'jsx',
    next: 'tsx',
    nextjs: 'tsx',
    py: 'python',
    sh: 'bash',
    shell: 'bash',
    zsh: 'bash',
    yml: 'yaml',
    rs: 'rust',
    h: 'c',
    hpp: 'cpp',
    'c++': 'cpp',
    'c#': 'clike',
    cs: 'clike',
    kt: 'kotlin',
    md: 'markdown',
    html: 'markup',
    xml: 'markup',
    svg: 'markup',
  };
  return map[lower] || lower;
}

export function CodeBlock({
  code,
  language = 'text',
  filename,
  className,
  showLineNumbers = false,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const codeRef = useRef<HTMLElement>(null);

  const normalizedLang = normalizeLanguage(language);
  const displayLang = (language || 'text').toUpperCase();

  useEffect(() => {
    if (codeRef.current) {
      Prism.highlightElement(codeRef.current);
    }
  }, [code, normalizedLang]);

  const handleCopy = useCallback(async () => {
    if (!code) return;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(code);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = code;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy code: ', err);
    }
  }, [code]);

  return (
    <div
      className={cn(
        'my-4 rounded-xl border border-stone-800 bg-[#141416] text-stone-200 overflow-hidden shadow-md font-sans text-xs',
        className
      )}
    >
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-stone-800/80 bg-stone-900/60 select-none">
        <div className="flex items-center space-x-2 text-stone-400 font-mono text-xs">
          {filename ? (
            <>
              <FileCode size={14} className="text-amber-500" />
              <span className="font-medium text-stone-300">{filename}</span>
            </>
          ) : (
            <>
              <Terminal size={14} className="text-stone-500" />
              <span className="font-semibold text-stone-400">{displayLang}</span>
            </>
          )}
        </div>

        <button
          onClick={handleCopy}
          type="button"
          aria-label={copied ? 'Copied code' : 'Copy code'}
          className={cn(
            'flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs transition-colors duration-150',
            copied
              ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/50'
              : 'hover:bg-stone-800 text-stone-400 hover:text-stone-200 border border-transparent'
          )}
        >
          {copied ? (
            <>
              <Check size={13} className="text-emerald-400" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Copy size={13} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Code body */}
      <div className="relative overflow-x-auto p-4 font-mono text-[13.5px] leading-relaxed">
        <pre className={cn('margin-0 bg-transparent p-0 overflow-visible', showLineNumbers && 'line-numbers')}>
          <code
            ref={codeRef}
            className={`language-${normalizedLang}`}
            style={{
              fontFamily:
                'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
              textShadow: 'none',
            }}
          >
            {code}
          </code>
        </pre>
      </div>
    </div>
  );
}
