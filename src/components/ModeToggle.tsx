import React from 'react';
import { Sparkles, Code, Brain } from 'lucide-react';
import type { Mode } from '@/lib/types';
import { cn } from '@/lib/utils';

export interface ModeToggleProps {
  /** Current selected mode ('default' | 'coding' | 'reasoning') */
  value: Mode;
  /** Callback fired when user selects a different mode */
  onChange: (mode: Mode) => void;
  /** Optional custom CSS classes for container */
  className?: string;
  /** Visual size variant of the toggle component */
  size?: 'sm' | 'md' | 'lg';
  /** Whether to render textual labels next to icons */
  showLabels?: boolean;
  /** Compact mode for tight topbar spaces */
  compact?: boolean;
  /** Disable switching modes */
  disabled?: boolean;
}

interface ModeOption {
  id: Mode;
  label: string;
  shortLabel: string;
  description: string;
  icon: React.ElementType;
  badge?: string;
}

const MODE_OPTIONS: ModeOption[] = [
  {
    id: 'default',
    label: 'General Chat',
    shortLabel: 'General',
    description: 'Balanced assistant for creative tasks, quick answers, and general queries.',
    icon: Sparkles,
  },
  {
    id: 'coding',
    label: 'Coding Expert',
    shortLabel: 'Coding',
    description: 'Optimized for high-precision code generation, debugging, and refactoring.',
    icon: Code,
    badge: 'Fast',
  },
  {
    id: 'reasoning',
    label: 'Deep Reasoning',
    shortLabel: 'Reasoning',
    description: 'Step-by-step mathematical logic, detailed problem solving, and KaTeX rendering.',
    icon: Brain,
    badge: 'Math',
  },
];

/**
 * ModeToggle allows users to seamlessly switch ABHYNEX AI between standard chat,
 * coding specialization, and step-by-step mathematical reasoning modes.
 */
export function ModeToggle({
  value,
  onChange,
  className,
  size = 'md',
  showLabels = true,
  compact = false,
  disabled = false,
}: ModeToggleProps) {
  // Normalize fallback if value is empty or unknown
  const activeMode = (value || 'default') as Mode;

  const handleSelect = (mode: Mode) => {
    if (disabled || mode === activeMode) return;
    onChange(mode);
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (disabled) return;
    let nextIndex = index;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextIndex = (index + 1) % MODE_OPTIONS.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      nextIndex = (index - 1 + MODE_OPTIONS.length) % MODE_OPTIONS.length;
    } else if (e.key === 'Home') {
      e.preventDefault();
      nextIndex = 0;
    } else if (e.key === 'End') {
      e.preventDefault();
      nextIndex = MODE_OPTIONS.length - 1;
    }

    if (nextIndex !== index) {
      const nextOption = MODE_OPTIONS[nextIndex];
      onChange(nextOption.id);
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label="Select Assistant Mode"
      className={cn(
        'inline-flex items-center p-1 rounded-full select-none transition-all duration-200',
        'bg-stone-200/70 dark:bg-stone-800/80 border border-stone-300/60 dark:border-stone-700/60',
        disabled && 'opacity-60 pointer-events-none',
        className
      )}
    >
      {MODE_OPTIONS.map((option, index) => {
        const Icon = option.icon;
        const isActive = activeMode === option.id;

        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            tabIndex={isActive ? 0 : -1}
            disabled={disabled}
            onClick={() => handleSelect(option.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            title={`${option.label}: ${option.description}`}
            className={cn(
              'relative flex items-center gap-1.5 rounded-full font-medium transition-all duration-200 outline-none',
              'focus-visible:ring-2 focus-visible:ring-amber-500 dark:focus-visible:ring-amber-400 focus-visible:ring-offset-1',
              size === 'sm' && 'px-2 py-1 text-xs',
              size === 'md' && 'px-3 py-1.5 text-xs sm:text-sm',
              size === 'lg' && 'px-4 py-2 text-sm',
              isActive
                ? 'bg-amber-700 dark:bg-amber-600 text-stone-50 shadow-sm font-semibold'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 hover:bg-stone-300/50 dark:hover:bg-stone-700/50'
            )}
          >
            <Icon
              className={cn(
                'shrink-0 transition-transform duration-200',
                size === 'sm' && 'w-3.5 h-3.5',
                size === 'md' && 'w-4 h-4',
                size === 'lg' && 'w-4.5 h-4.5',
                isActive && 'scale-110 text-amber-200 dark:text-amber-100'
              )}
            />

            {showLabels && (
              <span className={cn('truncate', compact && 'hidden sm:inline')}>
                {compact ? option.shortLabel : option.label}
              </span>
            )}

            {option.badge && !compact && size !== 'sm' && (
              <span
                className={cn(
                  'ml-0.5 px-1.5 py-0.2 text-[10px] uppercase tracking-wider rounded-full font-mono font-bold',
                  isActive
                    ? 'bg-stone-900/40 text-amber-100'
                    : 'bg-stone-300/80 dark:bg-stone-700/80 text-stone-600 dark:text-stone-300'
                )}
              >
                {option.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default ModeToggle;
