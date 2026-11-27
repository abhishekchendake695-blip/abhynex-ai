import React, { useState, useRef, useEffect, useCallback, ChangeEvent, KeyboardEvent } from 'react';
import {
  Paperclip,
  Mic,
  MicOff,
  Send,
  Square,
  X,
  FileText,
  Image as ImageIcon,
  Sparkles,
  Code2,
  Brain,
  AlertCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Mode, Model } from '@/lib/types';

export interface ComposerProps {
  onSend: (message: string, attachments?: File[]) => void;
  onStop?: () => void;
  isStreaming?: boolean;
  disabled?: boolean;
  placeholder?: string;
  mode?: Mode;
  model?: Model;
  className?: string;
}

interface AttachedFileItem {
  id: string;
  file: File;
  name: string;
  sizeFormatted: string;
  type: 'image' | 'code' | 'document' | 'other';
  previewUrl?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileType(file: File): 'image' | 'code' | 'document' | 'other' {
  if (file.type.startsWith('image/')) return 'image';
  const name = file.name.toLowerCase();
  const codeExtensions = ['.ts', '.tsx', '.js', '.jsx', '.py', '.cpp', '.c', '.h', '.java', '.go', '.rs', '.html', '.css', '.json', '.sql'];
  if (codeExtensions.some((ext) => name.endsWith(ext)) || file.type.includes('javascript') || file.type.includes('json')) {
    return 'code';
  }
  const docExtensions = ['.pdf', '.txt', '.md', '.doc', '.docx', '.csv'];
  if (docExtensions.some((ext) => name.endsWith(ext)) || file.type.includes('pdf') || file.type.includes('text')) {
    return 'document';
  }
  return 'other';
}

export function Composer({
  onSend,
  onStop,
  isStreaming = false,
  disabled = false,
  placeholder,
  mode = 'default',
  model,
  className,
}: ComposerProps) {
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<AttachedFileItem[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [showMicNotice, setShowMicNotice] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getPlaceholderText = useCallback(() => {
    if (placeholder) return placeholder;
    if (mode === 'coding') return 'Ask a coding question, request refactoring, or paste code...';
    if (mode === 'reasoning') return 'Enter a complex math or logic problem for step-by-step reasoning...';
    return 'Message ABHYNEX Ai... (Shift+Enter for new line)';
  }, [mode, placeholder]);

  const adjustHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = 'auto';
    const computedStyle = window.getComputedStyle(textarea);
    const lineHeight = parseInt(computedStyle.lineHeight || '24', 10);
    const padding = parseInt(computedStyle.paddingTop || '12', 10) + parseInt(computedStyle.paddingBottom || '12', 10);
    const maxHeight = lineHeight * 6 + padding;
    const newHeight = Math.min(textarea.scrollHeight, maxHeight);
    textarea.style.height = `${newHeight}px`;
  }, []);

  useEffect(() => {
    adjustHeight();
  }, [text, adjustHeight]);

  const handleTextChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
  };

  const handleSend = useCallback(() => {
    const trimmedText = text.trim();
    if ((!trimmedText && attachments.length === 0) || disabled || isStreaming) return;

    const filesToSend = attachments.map((a) => a.file);
    onSend(trimmedText, filesToSend.length > 0 ? filesToSend : undefined);

    setText('');
    attachments.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    setAttachments([]);

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [text, attachments, disabled, isStreaming, onSend]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newAttachments: AttachedFileItem[] = Array.from(files).map((file) => {
      const fileType = getFileType(file);
      let previewUrl: string | undefined;
      if (fileType === 'image') {
        previewUrl = URL.createObjectURL(file);
      }
      return {
        id: Math.random().toString(36).substring(2, 9),
        file,
        name: file.name,
        sizeFormatted: formatFileSize(file.size),
        type: fileType,
        previewUrl,
      };
    });

    setAttachments((prev) => [...prev, ...newAttachments]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => {
      const itemToRemove = prev.find((item) => item.id === id);
      if (itemToRemove?.previewUrl) {
        URL.revokeObjectURL(itemToRemove.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const toggleMic = () => {
    if (isListening) {
      setIsListening(false);
      setShowMicNotice(false);
    } else {
      setIsListening(true);
      setShowMicNotice(true);
      const timer = setTimeout(() => {
        setIsListening(false);
        setShowMicNotice(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  };

  const isSendDisabled = (text.trim().length === 0 && attachments.length === 0) || disabled;

  return (
    <div className={cn('relative w-full max-w-3xl mx-auto px-4 pb-4 pt-1', className)}>
      {showMicNotice && (
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-900/90 text-amber-100 text-xs shadow-md border border-amber-700/50 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <Mic className="w-3.5 h-3.5 animate-pulse text-amber-400" />
          <span>Voice dictation is active (simulated demo)</span>
        </div>
      )}

      <div
        className={cn(
          'relative flex flex-col rounded-2xl border transition-all duration-200 shadow-sm',
          'bg-stone-50/90 dark:bg-stone-900/90 backdrop-blur-md',
          'border-stone-200 dark:border-stone-800',
          'focus-within:border-amber-600/70 dark:focus-within:border-amber-500/70 focus-within:ring-2 focus-within:ring-amber-500/20 shadow-md',
          disabled && 'opacity-60 cursor-not-allowed'
        )}
      >
        {mode !== 'default' && (
          <div className="flex items-center gap-1.5 px-4 pt-2.5 text-xs font-medium text-amber-800 dark:text-amber-400">
            {mode === 'coding' && (
              <>
                <Code2 className="w-3.5 h-3.5" />
                <span>Coding Mode — Enhanced for code generation, bug fixing & architecture</span>
              </>
            )}
            {mode === 'reasoning' && (
              <>
                <Brain className="w-3.5 h-3.5" />
                <span>Reasoning Mode — Optimized for step-by-step logic & KaTeX mathematics</span>
              </>
            )}
          </div>
        )}

        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 px-3 pt-3">
            {attachments.map((item) => (
              <div
                key={item.id}
                className="group relative flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-xl text-xs bg-stone-200/80 dark:bg-stone-800/80 border border-stone-300/60 dark:border-stone-700/60 text-stone-800 dark:text-stone-200"
              >
                {item.type === 'image' && item.previewUrl ? (
                  <img src={item.previewUrl} alt={item.name} className="w-5 h-5 object-cover rounded" />
                ) : item.type === 'code' ? (
                  <Code2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                ) : (
                  <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                )}
                <span className="max-w-[140px] truncate font-medium">{item.name}</span>
                <span className="text-[10px] text-stone-500 dark:text-stone-400">{item.sizeFormatted}</span>
                <button
                  type="button"
                  onClick={() => removeAttachment(item.id)}
                  aria-label={`Remove file ${item.name}`}
                  className="p-0.5 rounded-full hover:bg-stone-300 dark:hover:bg-stone-700 text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2 p-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            multiple
            className="hidden"
            aria-label="Upload file attachment"
          />

          <button
            type="button"
            onClick={handleFileClick}
            disabled={disabled || isStreaming}
            title="Attach code file, document, or image"
            aria-label="Attach code file, document, or image"
            className={cn(
              'p-2.5 rounded-full text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500',
              (disabled || isStreaming) && 'opacity-50 cursor-not-allowed'
            )}
          >
            <Paperclip className="w-5 h-5" />
          </button>

          <textarea
            ref={textareaRef}
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            placeholder={getPlaceholderText()}
            disabled={disabled}
            rows={1}
            className={cn(
              'flex-1 resize-none bg-transparent py-2 px-1 text-sm md:text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none leading-relaxed max-h-[160px]',
              disabled && 'cursor-not-allowed'
            )}
          />

          <button
            type="button"
            onClick={toggleMic}
            disabled={disabled || isStreaming}
            title={isListening ? 'Stop mic' : 'Voice input'}
            aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
            className={cn(
              'p-2.5 rounded-full text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500',
              isListening && 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 animate-pulse',
              (disabled || isStreaming) && 'opacity-50 cursor-not-allowed'
            )}
          >
            {isListening ? <MicOff className="w-5 h-5 text-amber-600 dark:text-amber-400" /> : <Mic className="w-5 h-5" />}
          </button>

          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              title="Stop generating"
              aria-label="Stop generating response"
              className="p-2.5 rounded-full bg-amber-800 hover:bg-amber-900 dark:bg-amber-600 dark:hover:bg-amber-500 text-white shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 active:scale-95"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSend}
              disabled={isSendDisabled}
              title="Send message (Enter)"
              aria-label="Send message"
              className={cn(
                'p-2.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 active:scale-95 shadow-sm',
                isSendDisabled
                  ? 'bg-stone-200 dark:bg-stone-800 text-stone-400 dark:text-stone-600 cursor-not-allowed shadow-none'
                  : 'bg-amber-800 hover:bg-amber-900 dark:bg-amber-600 dark:hover:bg-amber-500 text-white'
              )}
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between px-2 pt-1.5 text-[11px] text-stone-400 dark:text-stone-500 font-sans">
        <span>ABHYNEX Ai may produce creative ideas. Verify critical information.</span>
        {model && <span className="hidden sm:inline font-mono text-[10px] opacity-75">{model.name}</span>}
      </div>
    </div>
  );
}
