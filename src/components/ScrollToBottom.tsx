import React from 'react';
import { ArrowDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ScrollToBottomProps {
  /** Callback fired when button is clicked */
  onClick: () => void;
  /** Whether the button should be visible */
  show?: boolean;
  /** Alias for `show` */
  visible?: boolean;
  /** Optional count of unread / new incoming messages */
  count?: number;
  /** Optional custom CSS classes */
  className?: string;
}

/**
 * Floating Scroll-To-Bottom button with smooth entry/exit animation and unread message counter badge.
 * Designed for ABHYNEX Ai warm editorial theme.
 */
export function ScrollToBottom({
  onClick,
  show,
  visible,
  count = 0,
  className,
}: ScrollToBottomProps) {
  const isVisible = show ?? visible ?? false;

  if (!isVisible) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={count > 0 ? `Scroll to bottom (${count} new messages)` : 'Scroll to bottom'}
      title="Scroll to latest message"
      className={cn(
        'group absolute bottom-5 right-6 z-30 flex items-center gap-2 rounded-full px-3.5 py-2.5',
        'bg-stone-900/90 text-stone-100 shadow-lg shadow-stone-950/20 backdrop-blur-md',
        'hover:bg-stone-800 hover:shadow-xl hover:scale-105 active:scale-95',
        'dark:bg-stone-100/95 dark:text-stone-900 dark:shadow-stone-950/40 dark:hover:bg-white',
        'border border-stone-700/50 dark:border-stone-200/50',
        'transition-all duration-200 ease-out focus:outline-none focus:ring-2 focus:ring-terracotta-500/50 focus:ring-offset-2 dark:focus:ring-offset-stone-900',
        'animate-in fade-in slide-in-from-bottom-3 duration-200',
        className
      )}
    >
      <ArrowDown className="h-4 w-4 transition-transform duration-200 group-hover:translate-y-0.5" />

      {count > 0 ? (
        <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wide">
          <span>New messages</span>
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-terracotta-600 px-1.5 text-[11px] font-bold text-white dark:bg-terracotta-500">
            {count > 99 ? '99+' : count}
          </span>
        </span>
      ) : (
        <span className="hidden text-xs font-medium opacity-0 transition-all duration-200 sm:inline-block sm:max-w-0 sm:overflow-hidden sm:whitespace-nowrap sm:group-hover:max-w-xs sm:group-hover:opacity-100">
          Scroll to bottom
        </span>
      )}
    </button>
  );
}

export default ScrollToBottom;
