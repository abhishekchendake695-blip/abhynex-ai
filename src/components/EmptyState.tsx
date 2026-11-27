import React from 'react';
import {
  Code2,
  Calculator,
  Search,
  Zap,
  ArrowRight,
  Brain,
  Sparkles,
  Cpu,
  Globe,
  Terminal,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Mode } from '@/lib/types';

export interface SuggestionItem {
  id: string;
  title: string;
  description: string;
  prompt: string;
  icon: React.ComponentType<{ className?: string }>;
  mode: Mode;
  badge: string;
  accentColor: string;
}

export interface EmptyStateProps {
  /** Callback triggered when a suggestion card is selected */
  onSuggestionClick: (prompt: string, mode?: Mode) => void;
  /** Optional user display name */
  userName?: string;
  /** Custom wrapper CSS class */
  className?: string;
}

const SUGGESTIONS: SuggestionItem[] = [
  {
    id: 'coding-mode',
    title: 'Code & Systems Architecture',
    description: 'Write a high-performance REST API router in TypeScript with error boundary, input validation, and typed response handlers.',
    prompt: 'Write a high-performance REST API router in TypeScript using Next.js App Router with full request validation, custom error classes, and detailed type safety.',
    icon: Code2,
    mode: 'coding',
    badge: 'Coding Mode',
    accentColor: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20',
  },
  {
    id: 'math-reasoning',
    title: 'Mathematical Proof & Logic',
    description: 'Solve integral \\int_0^\\infty \\frac{x^3}{e^x - 1} dx step by step with full KaTeX LaTeX math notation and reasoning.',
    prompt: 'Solve the integral \\int_0^\\infty \\frac{x^3}{e^x - 1} dx step-by-step. Provide full mathematical proof and format all equations in clear LaTeX block math syntax.',
    icon: Calculator,
    mode: 'reasoning',
    badge: 'Reasoning Mode',
    accentColor: 'text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/20',
  },
  {
    id: 'groq-speed',
    title: 'Ultra-Fast Groq Synthesis',
    description: 'Compare microservices vs modular monoliths in a markdown table with latency, deployment complexity, and team trade-offs.',
    prompt: 'Create a detailed comparison table between Microservices architecture and Modular Monoliths. Evaluate scalability, deployment complexity, data consistency, and team velocity.',
    icon: Zap,
    mode: 'default',
    badge: 'Groq Speed Target',
    accentColor: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  },
  {
    id: 'web-research',
    title: 'Deep Research & Search',
    description: 'Synthesize the latest developments in AI function calling, tool use, and structured outputs for agentic workflows.',
    prompt: 'Analyze current best practices for LLM Tool Calling and Function Calling in 2025. Compare JSON Schema validation, tool selection strategies, and error recovery techniques.',
    icon: Search,
    mode: 'default',
    badge: 'Tavily & Exa Tools',
    accentColor: 'text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/20',
  },
];

const CAPABILITY_CHIPS = [
  { label: 'Gemini 1.5 Pro', icon: Sparkles },
  { label: 'Groq Llama 3.3', icon: Zap },
  { label: 'DeepSeek R1', icon: Brain },
  { label: 'OpenRouter Models', icon: Cpu },
  { label: 'Tavily & Exa Search', icon: Globe },
  { label: 'KaTeX Math', icon: Calculator },
  { label: 'Code Highlighting', icon: Terminal },
];

/**
 * EmptyState component displayed when starting a new chat session in ABHYNEX Ai.
 * Features warm paper styling, gradient welcome greeting, and suggestion cards
 * that automatically fill the composer with specialized prompts and modes.
 */
export function EmptyState({ onSuggestionClick, userName = 'Guest', className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-between min-h-[calc(100vh-180px)] py-8 px-4 max-w-4xl mx-auto w-full text-center',
        className
      )}
    >
      {/* Top Welcome Section */}
      <div className="flex flex-col items-center max-w-2xl mt-4 mb-8">
        {/* ABHYNEX Original Geometric Logo Mark */}
        <div className="relative mb-6 group cursor-default">
          <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-amber-600/30 via-orange-500/20 to-amber-700/30 blur-md opacity-75 group-hover:opacity-100 transition duration-300" />
          <div className="relative w-16 h-16 rounded-2xl bg-stone-900 dark:bg-stone-950 border border-amber-500/30 flex items-center justify-center shadow-xl">
            <svg
              viewBox="0 0 40 40"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-10 h-10 text-amber-500"
              aria-label="ABHYNEX Logo Mark"
            >
              <path
                d="M20 4L34 12V28L20 36L6 28V12L20 4Z"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinejoin="round"
                className="opacity-90"
              />
              <path
                d="M20 12L28 17V27L20 31L12 27V17L20 12Z"
                fill="currentColor"
                className="opacity-20"
              />
              <path
                d="M20 12V31M12 17L28 27M28 17L12 27"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        {/* Multicolour Gradient Greeting */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-stone-900 dark:text-stone-100 mb-3 font-serif">
          Hello,{' '}
          <span className="bg-gradient-to-r from-amber-700 via-orange-600 to-amber-600 dark:from-amber-400 dark:via-orange-300 dark:to-amber-300 bg-clip-text text-transparent">
            {userName}
          </span>
        </h1>

        <p className="text-base sm:text-lg text-stone-600 dark:text-stone-300 max-w-xl leading-relaxed">
          Welcome to <strong className="font-semibold text-stone-900 dark:text-stone-100">ABHYNEX Ai</strong>. How can I assist your engineering, mathematical reasoning, or research today?
        </p>
      </div>

      {/* Suggestion Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 w-full mb-8 text-left">
        {SUGGESTIONS.map((item) => {
          const IconComponent = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSuggestionClick(item.prompt, item.mode)}
              className={cn(
                'group relative flex flex-col justify-between p-4 sm:p-5 rounded-2xl',
                'bg-white dark:bg-stone-850/80 border border-stone-200 dark:border-stone-800',
                'hover:border-amber-500/40 dark:hover:border-amber-500/40',
                'shadow-xs hover:shadow-md transition-all duration-200 text-left',
                'focus:outline-none focus:ring-2 focus:ring-amber-500/40'
              )}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={cn(
                        'w-8 h-8 rounded-lg flex items-center justify-center border',
                        item.accentColor
                      )}
                    >
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      {item.badge}
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-stone-400 dark:text-stone-500 group-hover:text-amber-600 dark:group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all" />
                </div>

                <h2 className="text-sm sm:text-base font-semibold text-stone-900 dark:text-stone-100 mb-1 group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors">
                  {item.title}
                </h2>

                <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="mt-4 pt-2 border-t border-stone-100 dark:border-stone-800/60 flex items-center justify-between text-xs text-stone-400 dark:text-stone-500">
                <span>Click to load prompt</span>
                <span className="font-mono text-[10px] uppercase text-stone-400">Mode: {item.mode}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Capability Badges Bar */}
      <div className="w-full pt-4 border-t border-stone-200/60 dark:border-stone-800/60 flex flex-wrap items-center justify-center gap-2 text-xs text-stone-500 dark:text-stone-400">
        <span className="font-medium mr-1 text-stone-400 dark:text-stone-500">Powered by:</span>
        {CAPABILITY_CHIPS.map((chip, idx) => {
          const ChipIcon = chip.icon;
          return (
            <div
              key={idx}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-stone-100 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/60 text-stone-600 dark:text-stone-300"
            >
              <ChipIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>{chip.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
