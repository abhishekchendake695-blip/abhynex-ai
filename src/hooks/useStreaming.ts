import { useState, useRef, useCallback, useEffect } from 'react';

interface UseStreamingOptions {
  /** Delay between characters in typewriter effect (ms) */
  typewriterDelay?: number;
  /** Maximum buffer size before flushing */
  maxBufferSize?: number;
  /** Callback when streaming completes */
  onComplete?: (fullContent: string) => void;
  /** Callback when streaming is cancelled */
  onCancel?: () => void;
  /** Callback on error */
  onError?: (error: Error) => void;
}

interface UseStreamingReturn {
  /** Whether currently streaming */
  isStreaming: boolean;
  /** Current accumulated content */
  content: string;
  /** Content being typed out (for typewriter effect) */
  displayedContent: string;
  /** Start a new streaming session */
  startStream: (initialContent?: string) => void;
  /** Append a chunk to the stream */
  appendChunk: (chunk: string) => void;
  /** Complete the current stream */
  completeStream: () => void;
  /** Cancel the current stream */
  cancelStream: () => void;
  /** Reset all state */
  reset: () => void;
}

/**
 * Hook for managing streaming state with optional typewriter effect.
 * Handles chunk buffering, character-by-character reveal, and stream lifecycle.
 */
export function useStreaming(options: UseStreamingOptions = {}): UseStreamingReturn {
  const {
    typewriterDelay = 12,
    maxBufferSize = 100,
    onComplete,
    onCancel,
    onError,
  } = options;

  // Core streaming state
  const [isStreaming, setIsStreaming] = useState(false);
  const [content, setContent] = useState('');
  const [displayedContent, setDisplayedContent] = useState('');

  // Refs for managing async operations
  const bufferRef = useRef<string>('');
  const typewriterTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isCancelledRef = useRef(false);
  const isCompletingRef = useRef(false);
  const displayedContentRef = useRef('');

  // Keep displayedContentRef in sync
  useEffect(() => {
    displayedContentRef.current = displayedContent;
  }, [displayedContent]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (typewriterTimerRef.current) {
        clearTimeout(typewriterTimerRef.current);
      }
    };
  }, []);

  /**
   * Process the typewriter effect - reveals characters one by one
   */
  const processTypewriter = useCallback(() => {
    if (isCancelledRef.current) return;

    const buffer = bufferRef.current;
    const currentDisplayed = displayedContentRef.current;

    if (buffer.length === 0) {
      // Buffer empty, check if we're completing
      if (isCompletingRef.current) {
        // Flush any remaining content immediately
        if (currentDisplayed !== content) {
          setDisplayedContent(content);
        }
        isCompletingRef.current = false;
        setIsStreaming(false);
        onComplete?.(content);
      }
      return;
    }

    // Take next character from buffer
    const nextChar = buffer[0];
    bufferRef.current = buffer.slice(1);

    const newDisplayed = currentDisplayed + nextChar;
    setDisplayedContent(newDisplayed);

    // Schedule next character
    typewriterTimerRef.current = setTimeout(processTypewriter, typewriterDelay);
  }, [content, typewriterDelay, onComplete]);

  /**
   * Start a new streaming session
   */
  const startStream = useCallback((initialContent = '') => {
    // Clear any existing timers
    if (typewriterTimerRef.current) {
      clearTimeout(typewriterTimerRef.current);
      typewriterTimerRef.current = null;
    }

    // Reset state
    isCancelledRef.current = false;
    isCompletingRef.current = false;
    bufferRef.current = '';
    setContent(initialContent);
    setDisplayedContent(initialContent);
    setIsStreaming(true);
  }, []);

  /**
   * Append a chunk to the streaming buffer
   */
  const appendChunk = useCallback((chunk: string) => {
    if (isCancelledRef.current || !isStreaming) return;

    if (!chunk) return;

    // Update full content immediately
    setContent((prev) => prev + chunk);

    // Add to buffer for typewriter effect
    bufferRef.current += chunk;

    // If buffer gets too large, flush some immediately to prevent lag
    if (bufferRef.current.length > maxBufferSize) {
      const flushAmount = bufferRef.current.length - maxBufferSize;
      const toFlush = bufferRef.current.slice(0, flushAmount);
      bufferRef.current = bufferRef.current.slice(flushAmount);
      setDisplayedContent((prev) => prev + toFlush);
    }

    // Start typewriter if not already running
    if (!typewriterTimerRef.current) {
      typewriterTimerRef.current = setTimeout(processTypewriter, 0);
    }
  }, [isStreaming, maxBufferSize, processTypewriter]);

  /**
   * Complete the current stream - flush remaining buffer
   */
  const completeStream = useCallback(() => {
    if (!isStreaming || isCancelledRef.current) return;

    isCompletingRef.current = true;

    // If buffer is empty, complete immediately
    if (bufferRef.current.length === 0) {
      isCompletingRef.current = false;
      setIsStreaming(false);
      onComplete?.(content);
    }
    // Otherwise, processTypewriter will handle completion when buffer drains
  }, [isStreaming, content, onComplete]);

  /**
   * Cancel the current stream
   */
  const cancelStream = useCallback(() => {
    isCancelledRef.current = true;
    isCompletingRef.current = false;

    if (typewriterTimerRef.current) {
      clearTimeout(typewriterTimerRef.current);
      typewriterTimerRef.current = null;
    }

    bufferRef.current = '';
    setIsStreaming(false);
    onCancel?.();
  }, [onCancel]);

  /**
   * Reset all state to initial values
   */
  const reset = useCallback(() => {
    if (typewriterTimerRef.current) {
      clearTimeout(typewriterTimerRef.current);
      typewriterTimerRef.current = null;
    }

    isCancelledRef.current = false;
    isCompletingRef.current = false;
    bufferRef.current = '';
    setContent('');
    setDisplayedContent('');
    setIsStreaming(false);
  }, []);

  return {
    isStreaming,
    content,
    displayedContent,
    startStream,
    appendChunk,
    completeStream,
    cancelStream,
    reset,
  };
}

/**
 * Hook variant that returns only the streaming controller functions
 * without the displayed content (for cases where parent manages display)
 */
export function useStreamController(options: UseStreamingOptions = {}) {
  const {
    typewriterDelay = 12,
    maxBufferSize = 100,
    onComplete,
    onCancel,
    onError,
  } = options;

  const [isStreaming, setIsStreaming] = useState(false);
  const [content, setContent] = useState('');

  const bufferRef = useRef<string>('');
  const typewriterTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isCancelledRef = useRef(false);
  const isCompletingRef = useRef(false);

  useEffect(() => {
    return () => {
      if (typewriterTimerRef.current) {
        clearTimeout(typewriterTimerRef.current);
      }
    };
  }, []);

  const processTypewriter = useCallback(
    (flushCallback: (chunk: string) => void) => {
      if (isCancelledRef.current) return;

      const buffer = bufferRef.current;

      if (buffer.length === 0) {
        if (isCompletingRef.current) {
          isCompletingRef.current = false;
          setIsStreaming(false);
          onComplete?.(content);
        }
        return;
      }

      const nextChar = buffer[0];
      bufferRef.current = buffer.slice(1);
      flushCallback(nextChar);

      typewriterTimerRef.current = setTimeout(
        () => processTypewriter(flushCallback),
        typewriterDelay
      );
    },
    [content, typewriterDelay, onComplete]
  );

  const startStream = useCallback((initialContent = '') => {
    if (typewriterTimerRef.current) {
      clearTimeout(typewriterTimerRef.current);
      typewriterTimerRef.current = null;
    }
    isCancelledRef.current = false;
    isCompletingRef.current = false;
    bufferRef.current = '';
    setContent(initialContent);
    setIsStreaming(true);
  }, []);

  const appendChunk = useCallback(
    (chunk: string, flushCallback: (chunk: string) => void) => {
      if (isCancelledRef.current || !isStreaming) return;
      if (!chunk) return;

      setContent((prev) => prev + chunk);
      bufferRef.current += chunk;

      if (bufferRef.current.length > maxBufferSize) {
        const flushAmount = bufferRef.current.length - maxBufferSize;
        const toFlush = bufferRef.current.slice(0, flushAmount);
        bufferRef.current = bufferRef.current.slice(flushAmount);
        flushCallback(toFlush);
      }

      if (!typewriterTimerRef.current) {
        typewriterTimerRef.current = setTimeout(
          () => processTypewriter(flushCallback),
          0
        );
      }
    },
    [isStreaming, maxBufferSize, processTypewriter]
  );

  const completeStream = useCallback(() => {
    if (!isStreaming || isCancelledRef.current) return;
    isCompletingRef.current = true;

    if (bufferRef.current.length === 0) {
      isCompletingRef.current = false;
      setIsStreaming(false);
      onComplete?.(content);
    }
  }, [isStreaming, content, onComplete]);

  const cancelStream = useCallback(() => {
    isCancelledRef.current = true;
    isCompletingRef.current = false;

    if (typewriterTimerRef.current) {
      clearTimeout(typewriterTimerRef.current);
      typewriterTimerRef.current = null;
    }

    bufferRef.current = '';
    setIsStreaming(false);
    onCancel?.();
  }, [onCancel]);

  const reset = useCallback(() => {
    if (typewriterTimerRef.current) {
      clearTimeout(typewriterTimerRef.current);
      typewriterTimerRef.current = null;
    }
    isCancelledRef.current = false;
    isCompletingRef.current = false;
    bufferRef.current = '';
    setContent('');
    setIsStreaming(false);
  }, []);

  return {
    isStreaming,
    content,
    startStream,
    appendChunk,
    completeStream,
    cancelStream,
    reset,
  };
}

export default useStreaming;
