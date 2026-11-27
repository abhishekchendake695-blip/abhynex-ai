import React, { useState, useCallback, useMemo } from 'react';
import {
  Wrench,
  Search,
  Code,
  Terminal,
  Check,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Copy,
  Clock,
  Sparkles,
  Globe,
  Database,
  Cpu,
  FileJson,
  Play,
  XCircle,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { FunctionCall } from '@/lib/types';

export interface FunctionCallDisplayProps {
  call?: FunctionCall;
  name?: string;
  args?: Record<string, any> | string;
  result?: any;
  status?: 'pending' | 'executing' | 'completed' | 'failed' | 'cancelled';
  error?: string;
  executionTimeMs?: number;
  className?: string;
  defaultExpanded?: boolean;
}

/**
 * Maps function names to intuitive icons for tool display.
 */
function getToolIcon(functionName: string = '') {
  const name = functionName.toLowerCase();
  if (name.includes('search') || name.includes('tavily') || name.includes('exa')) {
    return <Search className="w-4 h-4 text-sky-600 dark:text-sky-400" />;
  }
  if (name.includes('code') || name.includes('python') || name.includes('eval') || name.includes('script')) {
    return <Code className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
  }
  if (name.includes('terminal') || name.includes('exec') || name.includes('bash')) {
    return <Terminal className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
  }
  if (name.includes('web') || name.includes('fetch') || name.includes('http') || name.includes('url')) {
    return <Globe className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
  }
  if (name.includes('db') || name.includes('database') || name.includes('sql') || name.includes('query')) {
    return <Database className="w-4 h-4 text-purple-600 dark:text-purple-400" />;
  }
  if (name.includes('math') || name.includes('calc') || name.includes('reason')) {
    return <Cpu className="w-4 h-4 text-rose-600 dark:text-rose-400" />;
  }
  return <Wrench className="w-4 h-4 text-stone-600 dark:text-stone-400" />;
}

/**
 * Safely stringifies objects into formatted JSON strings.
 */
function formatJsonData(data: any): string {
  if (data === undefined || data === null) return '';
  if (typeof data === 'string') {
    try {
      const parsed = JSON.parse(data);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return data;
    }
  }
  try {
    return JSON.stringify(data, null, 2);
  } catch (err) {
    return String(data);
  }
}

export function FunctionCallDisplay({
  call,
  name: propName,
  args: propArgs,
  result: propResult,
  status: propStatus,
  error: propError,
  executionTimeMs: propTime,
  className,
  defaultExpanded = false,
}: FunctionCallDisplayProps) {
  const [isExpanded, setIsExpanded] = useState<boolean>(defaultExpanded);
  const [copiedSection, setCopiedSection] = useState<'args' | 'result' | null>(null);

  const functionName = call?.name || propName || 'tool_execution';
  const rawArgs = call?.args !== undefined ? call.args : propArgs;
  const rawResult = call?.result !== undefined ? call.result : propResult;
  const status = call?.status || propStatus || (rawResult !== undefined ? 'completed' : 'executing');
  const error = call?.error || propError;
  const executionTimeMs = call?.executionTimeMs !== undefined ? call.executionTimeMs : propTime;

  const formattedArgs = useMemo(() => formatJsonData(rawArgs), [rawArgs]);
  const formattedResult = useMemo(() => formatJsonData(rawResult), [rawResult]);

  const handleCopy = useCallback(
    (text: string, section: 'args' | 'result', e: React.MouseEvent) => {
      e.stopPropagation();
      navigator.clipboard.writeText(text);
      setCopiedSection(section);
      setTimeout(() => setCopiedSection(null), 2000);
    },
    []
  );

  const isExecuting = status === 'executing' || status === 'pending';
  const isFailed = status === 'failed' || Boolean(error);
  const isCompleted = status === 'completed';

  return (
    <div
      className={cn(
        'my-3 rounded-xl border text-xs font-sans transition-all duration-200 overflow-hidden shadow-sm',
        isFailed
          ? 'border-rose-300/70 bg-rose-50/40 dark:border-rose-900/50 dark:bg-rose-950/20'
          : isExecuting
          ? 'border-amber-300/70 bg-amber-50/30 dark:border-amber-900/40 dark:bg-amber-950/10'
          : 'border-stone-200/80 bg-stone-50/70 dark:border-stone-800/80 dark:bg-stone-900/40',
        className
      )}
    >
      {/* Header Bar */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        className={cn(
          'w-full flex items-center justify-between px-3.5 py-2.5 select-none transition-colors text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-500/50',
          'hover:bg-stone-100/60 dark:hover:bg-stone-800/40'
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1 rounded-md bg-stone-200/60 dark:bg-stone-800/80 shrink-0">
            {getToolIcon(functionName)}
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono font-medium text-stone-800 dark:text-stone-200 truncate max-w-[220px] sm:max-w-xs">
              {functionName}
            </span>

            {/* Status indicator badge */}
            {isExecuting && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 animate-pulse">
                <Loader2 className="w-3 h-3 animate-spin text-amber-600 dark:text-amber-400" />
                Executing...
              </span>
            )}

            {isCompleted && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                Called
              </span>
            )}

            {isFailed && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60">
                <XCircle className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                Failed
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 text-stone-400 shrink-0 ml-2">
          {executionTimeMs !== undefined && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-mono text-stone-500 dark:text-stone-400">
              <Clock className="w-3 h-3" />
              {executionTimeMs}ms
            </span>
          )}
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-stone-500 dark:text-stone-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-stone-500 dark:text-stone-400" />
          )}
        </div>
      </button>

      {/* Expanded Content Drawer */}
      {isExpanded && (
        <div className="border-t border-stone-200/60 dark:border-stone-800/60 p-3 space-y-3 bg-white/40 dark:bg-stone-950/30">
          {/* Function Arguments */}
          {formattedArgs && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold tracking-wider uppercase text-stone-500 dark:text-stone-400 flex items-center gap-1">
                  <FileJson className="w-3 h-3" />
                  Parameters / Input
                </span>
                <button
                  type="button"
                  onClick={(e) => handleCopy(formattedArgs, 'args', e)}
                  className="inline-flex items-center gap-1 text-[11px] text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200 transition-colors"
                  title="Copy arguments"
                >
                  {copiedSection === 'args' ? (
                    <>
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-2.5 rounded-lg bg-stone-900 text-stone-100 dark:bg-stone-950 font-mono text-[11px] leading-relaxed overflow-x-auto max-h-48 border border-stone-800">
                <code>{formattedArgs}</code>
              </pre>
            </div>
          )}

          {/* Error Display */}
          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div className="min-w-0 text-[11px]">
                <p className="font-semibold mb-0.5">Execution Error</p>
                <p className="font-mono whitespace-pre-wrap">{error}</p>
              </div>
            </div>
          )}

          {/* Function Result */}
          {formattedResult && !error && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold tracking-wider uppercase text-stone-500 dark:text-stone-400 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-terracotta-500" />
                  Tool Output / Result
                </span>
                <button
                  type="button"
                  onClick={(e) => handleCopy(formattedResult, 'result', e)}
                  className="inline-flex items-center gap-1 text-[11px] text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200 transition-colors"
                  title="Copy output"
                >
                  {copiedSection === 'result' ? (
                    <>
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-2.5 rounded-lg bg-stone-900 text-stone-100 dark:bg-stone-950 font-mono text-[11px] leading-relaxed overflow-x-auto max-h-60 border border-stone-800">
                <code>{formattedResult}</code>
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
