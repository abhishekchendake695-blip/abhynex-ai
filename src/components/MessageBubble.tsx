import React, { useState, useCallback } from 'react';
import type { Message } from '@/lib/types';
import { MarkdownRenderer } from './MarkdownRenderer';
import { ThinkingIndicator } from './ThinkingIndicator';
import { FunctionCallDisplay } from './FunctionCallDisplay';
import { cn, formatDate } from '@/lib/utils';
import {
  Copy,
  Check,
  RotateCcw,
  ThumbsUp,
  ThumbsDown,
  Edit2,
  Trash2,
  Brain,
  ChevronDown,
  ChevronUp,
  Sparkles,
  User,
  AlertCircle,
  Wrench,
} from 'lucide-react';

export interface MessageBubbleProps {
  message: Message;
  onAction?: (
    action: 'copy' | 'regenerate' | 'like' | 'dislike' | 'edit' | 'delete',
    messageId: string,
    payload?: string
  ) => void;
  isStreaming?: boolean;
}

export function MessageBubble({
  message,
  onAction,
  isStreaming = false,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const [liked, setLiked] = useState<boolean | undefined>(message.liked);
  const [disliked, setDisliked] = useState<boolean | undefined>(message.disliked);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const [showReasoning, setShowReasoning] = useState(true);

  const isUser = message.role === 'user';
  const isAssistant = message.role === 'assistant';
  const isSystem = message.role === 'system';

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      if (onAction) {
        onAction('copy', message.id);
      }
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  }, [message.content, message.id, onAction]);

  const handleLike = useCallback(() => {
    const nextState = !liked;
    setLiked(nextState);
    if (nextState) setDisliked(false);
    if (onAction) {
      onAction('like', message.id);
    }
  }, [liked, message.id, onAction]);

  const handleDislike = useCallback(() => {
    const nextState = !disliked;
    setDisliked(nextState);
    if (nextState) setLiked(false);
    if (onAction) {
      onAction('dislike', message.id);
    }
  }, [disliked, message.id, onAction]);

  const handleRegenerate = useCallback(() => {
    if (onAction) {
      onAction('regenerate', message.id);
    }
  }, [message.id, onAction]);

  const handleDelete = useCallback(() => {
    if (onAction) {
      onAction('delete', message.id);
    }
  }, [message.id, onAction]);

  const handleSaveEdit = useCallback(() => {
    if (editContent.trim() && editContent !== message.content) {
      if (onAction) {
        onAction('edit', message.id, editContent.trim());
      }
    }
    setIsEditing(false);
  }, [editContent, message.content, message.id, onAction]);

  if (isSystem) {
    return (
      <div className="my-4 flex items-center justify-center">
        <div className="flex items-center gap-2 rounded-full border border-stone-200 dark:border-stone-800 bg-stone-100/70 dark:bg-stone-900/70 px-4 py-1.5 text-xs text-stone-600 dark:text-stone-400">
          <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-500" />
          <span>{message.content}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'group relative my-5 transition-all duration-200 ease-in-out',
        isUser ? 'flex flex-col items-end' : 'flex flex-col items-start'
      )}
    >
      {/* USER MESSAGE BUBBLE */}
      {isUser ? (
        <div className="max-w-[88%] sm:max-w-[80%]">
          {/* Header info */}
          <div className="mb-1 flex items-center justify-end gap-2 pr-1 text-xs text-stone-400 dark:text-stone-500">
            <span>{formatDate(message.timestamp)}</span>
            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-200/60 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200">
              <User className="h-3 w-3" />
            </div>
          </div>

          {/* Bubble content / Edit area */}
          <div className="relative rounded-2xl rounded-tr-sm bg-amber-100/70 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-900/40 p-4 text-stone-900 dark:text-stone-100 shadow-sm">
            {isEditing ? (
              <div className="flex flex-col gap-3 min-w-[280px] sm:min-w-[400px]">
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full resize-y rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-stone-900 p-3 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-600/40"
                  rows={3}
                  autoFocus
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="rounded-md px-3 py-1.5 text-xs text-stone-600 dark:text-stone-400 hover:bg-stone-200/50 dark:hover:bg-stone-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    className="rounded-md bg-amber-700 dark:bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 dark:hover:bg-amber-500 transition-colors"
                  >
                    Save & Submit
                  </button>
                </div>
              </div>
            ) : (
              <div className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                {message.content}
              </div>
            )}

            {message.isEdited && (
              <span className="mt-1 block text-[10px] text-stone-400 dark:text-stone-500 italic">
                (edited)
              </span>
            )}
          </div>

          {/* Actions on hover/tap for User */}
          {!isEditing && (
            <div className="mt-1 flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150 pr-1">
              <button
                type="button"
                onClick={handleCopy}
                title="Copy prompt"
                className="rounded p-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                title="Edit prompt"
                className="rounded p-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              >
                <Edit2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleDelete}
                title="Delete prompt"
                className="rounded p-1 text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      ) : (
        /* ASSISTANT MESSAGE - WARM EDITORIAL READABLE STYLE (NO HEAVY BUBBLE) */
        <div className="w-full max-w-none pr-2">
          {/* Assistant header line */}
          <div className="mb-2 flex items-center gap-2.5 text-xs">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-stone-900 text-stone-100 dark:bg-stone-100 dark:text-stone-900 shadow-xs font-semibold text-[11px] tracking-tight">
              AX
            </div>

            <span className="font-medium text-stone-800 dark:text-stone-200 font-sans">
              ABHYNEX AI
            </span>

            {message.modelId && (
              <span className="rounded bg-stone-100 dark:bg-stone-850 px-1.5 py-0.5 text-[10px] text-stone-500 dark:text-stone-400 border border-stone-200/80 dark:border-stone-800">
                {message.modelId}
              </span>
            )}

            {message.mode && message.mode !== 'default' && (
              <span className="rounded bg-amber-100/80 dark:bg-amber-950/50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:text-amber-300 border border-amber-200/50 dark:border-amber-900/30 capitalize">
                {message.mode} mode
              </span>
            )}

            <span className="ml-auto text-[11px] text-stone-400 dark:text-stone-500">
              {formatDate(message.timestamp)}
            </span>
          </div>

          {/* Reasoning / Thinking Section */}
          {message.reasoning && (
            <div className="mb-4 rounded-xl border border-stone-200/80 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-900/40 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowReasoning(!showReasoning)}
                className="flex w-full items-center justify-between px-3.5 py-2 text-xs font-medium text-stone-600 dark:text-stone-400 hover:bg-stone-100/50 dark:hover:bg-stone-800/40 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Brain className="h-3.5 w-3.5 text-amber-700 dark:text-amber-500" />
                  <span>Reasoning Process</span>
                  {isStreaming && !message.content && (
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                    </span>
                  )}
                </div>
                {showReasoning ? (
                  <ChevronUp className="h-3.5 w-3.5 opacity-60" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                )}
              </button>

              {showReasoning && (
                <div className="border-t border-stone-200/60 dark:border-stone-800/60 px-3.5 py-3 text-xs leading-relaxed text-stone-600 dark:text-stone-400 font-mono bg-stone-100/30 dark:bg-stone-950/20 whitespace-pre-wrap overflow-x-auto">
                  {message.reasoning}
                </div>
              )}
            </div>
          )}

          {/* Function Tool Calls UI */}
          {message.toolCalls && message.toolCalls.length > 0 && (
            <div className="mb-4 space-y-2">
              {message.toolCalls.map((call) => (
                <FunctionCallDisplay
                  key={call.id}
                  call={call}
                  result={call.result}
                  status={call.status}
                />
              ))}
            </div>
          )}

          {/* Primary Response Content with Markdown & KaTeX */}
          <div className="prose dark:prose-invert max-w-none text-stone-900 dark:text-stone-100 leading-relaxed font-serif text-[15px] sm:text-base">
            {message.error ? (
              <div className="flex items-start gap-3 rounded-lg border border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 p-3.5 text-xs text-rose-800 dark:text-rose-300 font-sans">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                <div>
                  <p className="font-medium">Execution Error</p>
                  <p className="mt-0.5 opacity-90">{message.error}</p>
                </div>
              </div>
            ) : message.content ? (
              <MarkdownRenderer content={message.content} />
            ) : isStreaming ? (
              <ThinkingIndicator variant="shimmer" />
            ) : null}
          </div>

          {/* Active Soft Caret during streaming */}
          {isStreaming && message.content && (
            <span className="inline-block h-4 w-1.5 translate-y-0.5 animate-pulse bg-amber-700 dark:bg-amber-500 ml-1 rounded-xs" />
          )}

          {/* Action Bar for Assistant Message */}
          {!isStreaming && message.content && (
            <div className="mt-3 flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity duration-150">
              <button
                type="button"
                onClick={handleCopy}
                title="Copy response"
                className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-850 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span className="text-[11px]">Copy</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleRegenerate}
                title="Regenerate response"
                className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-850 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="text-[11px]">Retry</span>
              </button>

              <div className="mx-1 h-3 w-[1px] bg-stone-200 dark:bg-stone-800" />

              <button
                type="button"
                onClick={handleLike}
                title="Good response"
                className={cn(
                  'rounded-md p-1.5 transition-colors',
                  liked
                    ? 'text-amber-700 dark:text-amber-400 bg-amber-100/60 dark:bg-amber-950/40'
                    : 'text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-850'
                )}
              >
                <ThumbsUp className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={handleDislike}
                title="Bad response"
                className={cn(
                  'rounded-md p-1.5 transition-colors',
                  disliked
                    ? 'text-rose-700 dark:text-rose-400 bg-rose-100/60 dark:bg-rose-950/40'
                    : 'text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-850'
                )}
              >
                <ThumbsDown className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
