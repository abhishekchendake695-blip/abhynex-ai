import React, { useState } from 'react';
import { Brain, Sparkles, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ThinkingIndicatorProps {
  /** Visual style variant of the thinking state */
  variant?: 'dots' | 'shimmer' | 'line' | 'gradient' | 'compact';
  /** Optional custom text label (defaults to "Thinking...") */
  label?: string;
  /** Optional reasoning/thought process text stream */
  reasoningText?: string;
  /** Custom wrapper CSS classes */
  className?: string;
  /** Controlled expansion state for reasoning view */
  isExpanded?: boolean;
  /** Callback when user toggles reasoning visibility */
  onToggleExpand?: () => void;
}

/**
 * Animated thinking indicator component representing AI reasoning or generation state.
 * Supports multiple visual themes: warm shimmer, glowing gradient, pulsing dots, and expandable reasoning logs.
 */
export function ThinkingIndicator({
  variant = 'shimmer',
  label = 'Thinking...',
  reasoningText,
  className,
  isExpanded: controlledExpanded,
  onToggleExpand,
}: ThinkingIndicatorProps) {
  const [internalExpanded, setInternalExpanded] = useState(false);
  const isExpanded = controlledExpanded !== undefined ? controlledExpanded : internalExpanded;

  const handleToggle = () => {
    if (onToggleExpand) {
      onToggleExpand();
    } else {
      setInternalExpanded((prev) => !prev);
    }
  };

  // Compact variant for inline status chips
  if (variant === 'compact') {
    return (
      <div
        className={cn(
          'inline-flex items-center gap-2 px-3 py-1.5 rounded-full',
          'bg-stone-100 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700/60',
          'text-xs font-medium text-stone-600 dark:text-stone-300',
          'animate-pulse transition-all duration-200',
          className
        )}
        role="status"
        aria-live="polite"
      >
        <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 animate-spin" style={{ animationDuration: '3s' }} />
        <span>{label}</span>
      </div>
    );
  }

  // Pulsing dots variant
  if (variant === 'dots') {
    return (
      <div
        className={cn(
          'flex items-center gap-3 py-2 px-1 text-stone-600 dark:text-stone-300',
          className
        )}
        role="status"
        aria-live="polite"
      >
        <div className="w-6 h-6 rounded-lg bg-amber-500/10 dark:bg-amber-400/10 flex items-center justify-center text-amber-700 dark:text-amber-400">
          <Brain className="w-4 h-4 animate-pulse" />
        </div>
        <span className="text-sm font-serif italic text-stone-600 dark:text-stone-400">{label}</span>
        <div className="flex items-center gap-1.5 ml-1">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-600/80 dark:bg-amber-400/80 animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-1.5 h-1.5 rounded-full bg-amber-600/80 dark:bg-amber-400/80 animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-1.5 h-1.5 rounded-full bg-amber-600/80 dark:bg-amber-400/80 animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    );
  }

  // Animated gradient bar variant (Gemini style)
  if (variant === 'gradient') {
    return (
      <div
        className={cn('w-full max-width-full py-3 space-y-2', className)}
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center justify-between text-xs font-sans font-medium text-stone-500 dark:text-stone-400">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-spin" style={{ animationDuration: '4s' }} />
            <span>{label}</span>
          </div>
        </div>
        <div className="relative w-full h-1.5 overflow-hidden rounded-full bg-stone-200/70 dark:bg-stone-800">
          <div
            className="absolute inset-y-0 left-0 w-2/3 rounded-full bg-gradient-to-r from-amber-500 via-rose-500 to-amber-600 animate-shimmer"
            style={{
              backgroundSize: '200% 100%',
              animation: 'shimmer 2s infinite linear',
            }}
          />
        </div>
      </div>
    );
  }

  // Standard Warm Shimmer & Expandable Reasoning variant (Claude & Gemini hybrid style)
  return (
    <div
      className={cn(
        'w-full rounded-xl transition-all duration-200 overflow-hidden',
        'border border-stone-200/80 dark:border-stone-800/80',
        'bg-stone-50/70 dark:bg-stone-900/40',
        className
      )}
      role="status"
      aria-live="polite"
    >
      {/* Header Bar */}
      <div
        onClick={reasoningText ? handleToggle : undefined}
        className={cn(
          'flex items-center justify-between px-3.5 py-2.5 text-xs font-sans select-none',
          reasoningText ? 'cursor-pointer hover:bg-stone-100/60 dark:hover:bg-stone-800/40' : ''
        )}
      >
        <div className="flex items-center gap-2 text-stone-600 dark:text-stone-300">
          <div className="relative flex items-center justify-center">
            <Brain className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
          </div>
          <span className="font-medium tracking-wide">{label}</span>
        </div>

        <div className="flex items-center gap-3">
          {/* Subtle horizontal shimmer bar */}
          <div className="w-24 sm:w-32 h-1 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
            <div className="w-full h-full bg-gradient-to-r from-transparent via-amber-500/60 dark:via-amber-400/60 to-transparent animate-shimmer-slide" />
          </div>

          {/* Toggle button if reasoning text exists */}
          {reasoningText && (
            <button
              type="button"
              className="flex items-center gap-1 text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 font-sans transition-colors"
              aria-label={isExpanded ? 'Hide reasoning process' : 'Show reasoning process'}
            >
              <span className="hidden sm:inline text-[11px] font-medium">
                {isExpanded ? 'Hide process' : 'View process'}
              </span>
              {isExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Reasoning details preview panel */}
      {reasoningText && isExpanded && (
        <div className="px-3.5 py-3 border-t border-stone-200/60 dark:border-stone-800/60 bg-stone-100/50 dark:bg-stone-950/40">
          <div className="font-mono text-xs text-stone-600 dark:text-stone-400 leading-relaxed whitespace-pre-wrap max-h-60 overflow-y-auto font-normal pr-2 scrollbar-thin">
            {reasoningText}
          </div>
        </div>
      )}
    </div>
  );
}
