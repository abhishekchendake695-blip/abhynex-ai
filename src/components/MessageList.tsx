import React, { useRef, useEffect, useState, useCallback } from 'react';
import type { Message } from '@/lib/types';
import { MessageBubble } from './MessageBubble';
import { EmptyState } from './EmptyState';
import { ScrollToBottom } from './ScrollToBottom';
import { ThinkingIndicator } from './ThinkingIndicator';
import { cn } from '@/lib/utils';

export interface MessageListProps {
  messages: Message[];
  isStreaming?: boolean;
  streamingMessageId?: string | null;
  onEdit?: (messageId: string, newContent: string) => void;
  onRegenerate?: (messageId: string) => void;
  onCopy?: (content: string) => void;
  onLike?: (messageId: string) => void;
  onDislike?: (messageId: string) => void;
  onDelete?: (messageId: string) => void;
  onSuggestionClick?: (prompt: string) => void;
  activeModelName?: string;
  className?: string;
}

export function MessageList({
  messages,
  isStreaming = false,
  streamingMessageId = null,
  onEdit,
  onRegenerate,
  onCopy,
  onLike,
  onDislike,
  onDelete,
  onSuggestionClick,
  activeModelName,
  className,
}: MessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [userScrolledUp, setUserScrolledUp] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const prevMessagesLengthRef = useRef(messages.length);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior });
      setUserScrolledUp(false);
      setShowScrollButton(false);
      setUnreadCount(0);
    }
  }, []);

  const handleScroll = useCallback(() => {
    if (!containerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
    const isUp = distanceFromBottom > 120;

    setUserScrolledUp(isUp);
    setShowScrollButton(isUp);

    if (!isUp) {
      setUnreadCount(0);
    }
  }, []);

  useEffect(() => {
    if (!userScrolledUp) {
      scrollToBottom(isStreaming ? 'instant' : 'smooth');
    } else if (messages.length > prevMessagesLengthRef.current) {
      setUnreadCount((prev) => prev + (messages.length - prevMessagesLengthRef.current));
    }
    prevMessagesLengthRef.current = messages.length;
  }, [messages, isStreaming, userScrolledUp, scrollToBottom]);

  if (messages.length === 0) {
    return (
      <div className={cn('flex-1 overflow-y-auto px-4 py-8', className)}>
        <EmptyState onSuggestionClick={onSuggestionClick} activeModelName={activeModelName} />
      </div>
    );
  }

  const lastMessage = messages[messages.length - 1];
  const isThinking =
    isStreaming &&
    (!lastMessage || lastMessage.role !== 'assistant' || lastMessage.content.trim() === '');

  return (
    <div className={cn('relative flex-1 overflow-hidden flex flex-col', className)}>
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 scroll-smooth tab-focus-ring"
        aria-live="polite"
        aria-label="Chat messages list"
      >
        <div className="max-w-3xl mx-auto space-y-6 pb-8">
          {messages.map((message, index) => {
            const isLast = index === messages.length - 1;
            const isCurrentlyStreaming = isStreaming && message.id === streamingMessageId;

            return (
              <MessageBubble
                key={message.id}
                message={message}
                isLast={isLast}
                isStreaming={isCurrentlyStreaming}
                onEdit={onEdit}
                onRegenerate={onRegenerate}
                onCopy={onCopy}
                onLike={onLike}
                onDislike={onDislike}
                onDelete={onDelete}
              />
            );
          })}

          {isThinking && (
            <div className="py-4 flex flex-col space-y-2">
              <ThinkingIndicator variant="pulse" label="ABHYNEX AI is thinking..." />
            </div>
          )}

          <div ref={bottomRef} className="h-2" />
        </div>
      </div>

      <ScrollToBottom
        show={showScrollButton}
        onClick={() => scrollToBottom('smooth')}
        count={unreadCount}
      />
    </div>
  );
}
