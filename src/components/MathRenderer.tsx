import React, { Component, ReactNode } from 'react';
import { InlineMath, BlockMath } from 'react-katex';
import { cn } from '@/lib/utils';
import { AlertCircle } from 'lucide-react';

export interface MathRendererProps {
  /**
   * The raw LaTeX string or React node children containing LaTeX content.
   */
  children?: ReactNode;

  /**
   * Optional direct string input for LaTeX formula.
   */
  math?: string;

  /**
   * Whether to render in inline mode (e.g. $e = mc^2$).
   */
  inline?: boolean;

  /**
   * Whether to render in block/display mode (e.g. $$\int_{0}^{\infty} x^2 dx$$).
   */
  block?: boolean;

  /**
   * Alternative prop name for block mode matching KaTeX displayMode convention.
   */
  displayMode?: boolean;

  /**
   * Custom CSS class name for the wrapper element.
   */
  className?: string;

  /**
   * Custom error text color for KaTeX render errors.
   */
  errorColor?: string;
}

interface ErrorBoundaryProps {
  fallback: (error: Error) => ReactNode;
  children: ReactNode;
  resetKey?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Internal Error Boundary to capture KaTeX parsing errors gracefully,
 * especially during character-by-character typewriter streaming when LaTeX
 * formulas are incomplete (e.g., unmatched braces \frac{1}{).
 */
class MathErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(_error: Error) {
    // Suppress console error output for incomplete streaming LaTeX formulas
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  render() {
    if (this.state.hasError && this.state.error) {
      return this.props.fallback(this.state.error);
    }
    return this.props.children;
  }
}

/**
 * Extracts raw string content from React children or math prop.
 */
function extractMathString(math?: string, children?: ReactNode): string {
  if (typeof math === 'string') {
    return math;
  }
  if (typeof children === 'string') {
    return children;
  }
  if (typeof children === 'number') {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children
      .map((child) => (typeof child === 'string' || typeof child === 'number' ? String(child) : ''))
      .join('');
  }
  return '';
}

/**
 * Clean latex string by unwrapping wrapped delimiters if present.
 */
function cleanLatexString(str: string): string {
  let cleaned = str.trim();
  
  // Remove wrapping $$ ... $$
  if (cleaned.startsWith('$$') && cleaned.endsWith('$$') && cleaned.length >= 4) {
    cleaned = cleaned.slice(2, -2).trim();
  }
  // Remove wrapping \[ ... \]
  else if (cleaned.startsWith('\\[') && cleaned.endsWith('\\]') && cleaned.length >= 4) {
    cleaned = cleaned.slice(2, -2).trim();
  }
  // Remove wrapping \( ... \)
  else if (cleaned.startsWith('\\(') && cleaned.endsWith('\\)') && cleaned.length >= 4) {
    cleaned = cleaned.slice(2, -2).trim();
  }
  // Remove single wrapping $ ... $ if it spans entire string
  else if (cleaned.startsWith('$') && cleaned.endsWith('$') && cleaned.length >= 2 && !cleaned.slice(1, -1).includes('$')) {
    cleaned = cleaned.slice(1, -1).trim();
  }

  return cleaned;
}

export function MathRenderer({
  children,
  math,
  inline,
  block,
  displayMode,
  className,
  errorColor = '#ef4444',
}: MathRendererProps) {
  const isBlock = Boolean(block || displayMode || (!inline && (block !== false)));
  const rawContent = extractMathString(math, children);
  const mathContent = cleanLatexString(rawContent);

  if (!mathContent) {
    return null;
  }

  const renderFallback = (error: Error) => {
    if (isBlock) {
      return (
        <div
          className={cn(
            'my-3 p-3 rounded-xl bg-stone-100 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700/60',
            'text-xs font-mono text-stone-700 dark:text-stone-300 overflow-x-auto select-text',
            className
          )}
        >
          <div className="flex items-center gap-1.5 mb-1 text-amber-600 dark:text-amber-400 font-sans font-medium text-2xs">
            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
            <span>LaTeX (Rendering...)</span>
          </div>
          <code>{rawContent}</code>
        </div>
      );
    }

    return (
      <span
        className={cn(
          'inline-flex items-center px-1.5 py-0.5 rounded text-xs font-mono bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-stone-700',
          className
        )}
        title={error.message}
      >
        <code>{rawContent}</code>
      </span>
    );
  };

  const renderErrorProp = (error: any) => {
    return (
      <span
        className="inline-font font-mono text-2xs opacity-80"
        style={{ color: errorColor }}
      >
        {rawContent}
      </span>
    );
  };

  return (
    <MathErrorBoundary fallback={renderFallback} resetKey={mathContent}>
      {isBlock ? (
        <div
          className={cn(
            'abhynex-math-block my-4 py-2 px-3 overflow-x-auto rounded-lg text-stone-900 dark:text-stone-100 bg-stone-50/50 dark:bg-stone-900/40 border border-stone-200/50 dark:border-stone-800/50 flex justify-center items-center',
            className
          )}
        >
          <BlockMath math={mathContent} renderError={renderErrorProp} />
        </div>
      ) : (
        <span className={cn('abhynex-math-inline inline-block mx-0.5 align-baseline text-stone-900 dark:text-stone-100', className)}>
          <InlineMath math={mathContent} renderError={renderErrorProp} />
        </span>
      )}
    </MathErrorBoundary>
  );
}

export default MathRenderer;
