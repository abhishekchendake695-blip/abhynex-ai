import React, { useState, useCallback, useEffect } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  Printer,
  FileText,
  FileJson,
  FileCode,
  Settings2,
  Share2,
  FileDown,
  Sparkles,
} from 'lucide-react';
import { cn, formatDate } from '@/lib/utils';
import type { Chat, Message } from '@/lib/types';

export interface ExportDialogProps {
  open: boolean;
  onClose: () => void;
  chat: Chat | null;
}

export type ExportFormat = 'markdown' | 'json' | 'txt' | 'pdf';

export interface ExportOptions {
  includeTimestamps: boolean;
  includeReasoning: boolean;
  includeSystemPrompt: boolean;
  includeTools: boolean;
}

/**
 * Generates a clean Markdown export representation of the conversation.
 */
function generateMarkdown(chat: Chat, options: ExportOptions): string {
  const lines: string[] = [];
  lines.push(`# ${chat.title || 'Untitled Conversation'}`);
  lines.push(`*Exported from ABHYNEX AI on ${new Date().toLocaleDateString()}*`);
  lines.push(`- **Provider:** ${chat.providerId}`);
  lines.push(`- **Model:** ${chat.modelId}`);
  if (chat.mode) {
    lines.push(`- **Mode:** ${chat.mode}`);
  }
  lines.push('\n---\n');

  for (const msg of chat.messages) {
    if (msg.role === 'system' && !options.includeSystemPrompt) {
      continue;
    }

    const roleName =
      msg.role === 'user'
        ? 'User'
        : msg.role === 'assistant'
        ? 'ABHYNEX AI'
        : msg.role === 'system'
        ? 'System Prompt'
        : 'Tool / Function';

    let header = `### ${roleName}`;
    if (options.includeTimestamps && msg.timestamp) {
      header += ` _(${formatDate(msg.timestamp)})_`;
    }
    lines.push(header);
    lines.push('');

    if (options.includeReasoning && msg.reasoningContent) {
      lines.push('> **Reasoning Process:**');
      const reasoningLines = msg.reasoningContent.split('\n').map((l) => `> ${l}`);
      lines.push(reasoningLines.join('\n'));
      lines.push('');
    }

    if (options.includeTools && msg.functionCalls && msg.functionCalls.length > 0) {
      lines.push('```json');
      lines.push('// Function / Tool Calls');
      lines.push(JSON.stringify(msg.functionCalls, null, 2));
      lines.push('```');
      lines.push('');
    }

    lines.push(msg.content);
    lines.push('\n---\n');
  }

  return lines.join('\n');
}

/**
 * Generates a structured JSON export representation.
 */
function generateJSON(chat: Chat, options: ExportOptions): string {
  const exportData = {
    app: 'ABHYNEX AI',
    exportedAt: new Date().toISOString(),
    chat: {
      id: chat.id,
      title: chat.title,
      createdAt: chat.createdAt,
      updatedAt: chat.updatedAt,
      providerId: chat.providerId,
      modelId: chat.modelId,
      mode: chat.mode,
      messages: chat.messages
        .filter((m) => (m.role === 'system' ? options.includeSystemPrompt : true))
        .map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          timestamp: options.includeTimestamps ? m.timestamp : undefined,
          reasoningContent: options.includeReasoning ? m.reasoningContent : undefined,
          functionCalls: options.includeTools ? m.functionCalls : undefined,
        })),
    },
  };

  return JSON.stringify(exportData, null, 2);
}

/**
 * Generates a plain text format suitable for readable raw text logs.
 */
function generatePlainText(chat: Chat, options: ExportOptions): string {
  const lines: string[] = [];
  lines.push(`==================================================`);
  lines.push(`TITLE: ${chat.title || 'Untitled Conversation'}`);
  lines.push(`PROVIDER: ${chat.providerId} | MODEL: ${chat.modelId}`);
  lines.push(`DATE: ${new Date(chat.createdAt).toLocaleString()}`);
  lines.push(`==================================================\n`);

  for (const msg of chat.messages) {
    if (msg.role === 'system' && !options.includeSystemPrompt) {
      continue;
    }

    const roleLabel =
      msg.role === 'user' ? '[USER]' : msg.role === 'assistant' ? '[ABHYNEX AI]' : `[${msg.role.toUpperCase()}]`;
    const timestampStr = options.includeTimestamps && msg.timestamp ? ` (${formatDate(msg.timestamp)})` : '';

    lines.push(`${roleLabel}${timestampStr}`);
    lines.push('-'.repeat(40));

    if (options.includeReasoning && msg.reasoningContent) {
      lines.push('[THOUGHT PROCESS]');
      lines.push(msg.reasoningContent);
      lines.push('-'.repeat(20));
    }

    lines.push(msg.content);
    lines.push('\n');
  }

  return lines.join('\n');
}

/**
 * Triggers browser file download for text/blob content.
 */
function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Dialog for exporting AI conversations into multiple formats (Markdown, JSON, Text, Print/PDF).
 */
export function ExportDialog({ open, onClose, chat }: ExportDialogProps) {
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('markdown');
  const [copied, setCopied] = useState(false);
  const [options, setOptions] = useState<ExportOptions>({
    includeTimestamps: true,
    includeReasoning: true,
    includeSystemPrompt: false,
    includeTools: true,
  });

  // Handle Escape key to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const sanitizedTitle = (chat?.title || 'conversation')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/gi, '_')
    .slice(0, 40);

  const getExportContent = useCallback(() => {
    if (!chat) return '';
    switch (selectedFormat) {
      case 'markdown':
        return generateMarkdown(chat, options);
      case 'json':
        return generateJSON(chat, options);
      case 'txt':
        return generatePlainText(chat, options);
      case 'pdf':
        return generateMarkdown(chat, options);
      default:
        return '';
    }
  }, [chat, selectedFormat, options]);

  const handleDownload = () => {
    if (!chat) return;
    const content = getExportContent();

    switch (selectedFormat) {
      case 'markdown':
        downloadFile(content, `${sanitizedTitle}.md`, 'text/markdown');
        break;
      case 'json':
        downloadFile(content, `${sanitizedTitle}.json`, 'application/json');
        break;
      case 'txt':
        downloadFile(content, `${sanitizedTitle}.txt`, 'text/plain');
        break;
      case 'pdf':
        handlePrint();
        break;
    }
  };

  const handleCopy = async () => {
    const content = getExportContent();
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy conversation text: ', err);
    }
  };

  const handlePrint = () => {
    if (!chat) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const formattedMarkdown = generateMarkdown(chat, options);

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${chat.title || 'ABHYNEX AI Export'}</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Georgia, serif;
              line-height: 1.6;
              color: #1c1917;
              max-width: 800px;
              margin: 0 auto;
              padding: 40px 20px;
              background: #ffffff;
            }
            h1 { color: #854d0e; border-bottom: 2px solid #e7e5e4; padding-bottom: 8px; }
            h3 { margin-top: 24px; color: #44403c; border-bottom: 1px solid #f5f5f4; }
            pre { background: #f5f5f4; padding: 12px; border-radius: 6px; overflow-x: auto; font-family: monospace; }
            blockquote { border-left: 4px solid #d97706; margin: 0; padding-left: 16px; color: #78350f; background: #fffbeb; padding-top: 4px; padding-bottom: 4px; }
            hr { border: none; border-top: 1px solid #e7e5e4; margin: 24px 0; }
            @media print {
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          <pre style="white-space: pre-wrap; word-break: break-word; font-family: inherit;">${formattedMarkdown}</pre>
          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (!open || !chat) return null;

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="max-w-xl w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-stone-800 bg-stone-100/50 dark:bg-stone-900/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-400">
              <FileDown className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">Export Conversation</h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 truncate max-w-sm">{chat.title}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 hover:bg-stone-200/50 dark:hover:bg-stone-800 transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Format Selection Grid */}
          <div>
            <label className="text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider block mb-3">
              Select Export Format
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => setSelectedFormat('markdown')}
                className={cn(
                  'flex flex-col items-center justify-center p-3.5 rounded-xl border transition-all text-center gap-2',
                  selectedFormat === 'markdown'
                    ? 'border-amber-600 bg-amber-50/50 dark:bg-amber-950/20 text-amber-900 dark:text-amber-300 shadow-sm ring-1 ring-amber-600'
                    : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 bg-white dark:bg-stone-850 text-stone-700 dark:text-stone-300'
                )}
              >
                <FileCode className="w-6 h-6 text-amber-600 dark:text-amber-500" />
                <span className="text-xs font-medium">Markdown</span>
                <span className="text-[10px] text-stone-400 dark:text-stone-500">.md file</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedFormat('json')}
                className={cn(
                  'flex flex-col items-center justify-center p-3.5 rounded-xl border transition-all text-center gap-2',
                  selectedFormat === 'json'
                    ? 'border-amber-600 bg-amber-50/50 dark:bg-amber-950/20 text-amber-900 dark:text-amber-300 shadow-sm ring-1 ring-amber-600'
                    : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 bg-white dark:bg-stone-850 text-stone-700 dark:text-stone-300'
                )}
              >
                <FileJson className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                <span className="text-xs font-medium">JSON</span>
                <span className="text-[10px] text-stone-400 dark:text-stone-500">Structured data</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedFormat('txt')}
                className={cn(
                  'flex flex-col items-center justify-center p-3.5 rounded-xl border transition-all text-center gap-2',
                  selectedFormat === 'txt'
                    ? 'border-amber-600 bg-amber-50/50 dark:bg-amber-950/20 text-amber-900 dark:text-amber-300 shadow-sm ring-1 ring-amber-600'
                    : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 bg-white dark:bg-stone-850 text-stone-700 dark:text-stone-300'
                )}
              >
                <FileText className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                <span className="text-xs font-medium">Plain Text</span>
                <span className="text-[10px] text-stone-400 dark:text-stone-500">.txt log</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedFormat('pdf')}
                className={cn(
                  'flex flex-col items-center justify-center p-3.5 rounded-xl border transition-all text-center gap-2',
                  selectedFormat === 'pdf'
                    ? 'border-amber-600 bg-amber-50/50 dark:bg-amber-950/20 text-amber-900 dark:text-amber-300 shadow-sm ring-1 ring-amber-600'
                    : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 bg-white dark:bg-stone-850 text-stone-700 dark:text-stone-300'
                )}
              >
                <Printer className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                <span className="text-xs font-medium">PDF / Print</span>
                <span className="text-[10px] text-stone-400 dark:text-stone-500">Browser print</span>
              </button>
            </div>
          </div>

          {/* Export Options Toggles */}
          <div className="space-y-3 bg-white dark:bg-stone-850 p-4 rounded-xl border border-stone-200 dark:border-stone-800">
            <div className="flex items-center gap-2 mb-1">
              <Settings2 className="w-4 h-4 text-stone-500" />
              <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">Included Content Options</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="flex items-center gap-2.5 text-xs text-stone-700 dark:text-stone-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={options.includeTimestamps}
                  onChange={(e) => setOptions((prev) => ({ ...prev, includeTimestamps: e.target.checked }))}
                  className="w-4 h-4 rounded border-stone-300 dark:border-stone-700 text-amber-700 focus:ring-amber-600 dark:bg-stone-800"
                />
                Include Timestamps
              </label>

              <label className="flex items-center gap-2.5 text-xs text-stone-700 dark:text-stone-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={options.includeReasoning}
                  onChange={(e) => setOptions((prev) => ({ ...prev, includeReasoning: e.target.checked }))}
                  className="w-4 h-4 rounded border-stone-300 dark:border-stone-700 text-amber-700 focus:ring-amber-600 dark:bg-stone-800"
                />
                Include Reasoning / Math Steps
              </label>

              <label className="flex items-center gap-2.5 text-xs text-stone-700 dark:text-stone-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={options.includeTools}
                  onChange={(e) => setOptions((prev) => ({ ...prev, includeTools: e.target.checked }))}
                  className="w-4 h-4 rounded border-stone-300 dark:border-stone-700 text-amber-700 focus:ring-amber-600 dark:bg-stone-800"
                />
                Include Function & Tool Calls
              </label>

              <label className="flex items-center gap-2.5 text-xs text-stone-700 dark:text-stone-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={options.includeSystemPrompt}
                  onChange={(e) => setOptions((prev) => ({ ...prev, includeSystemPrompt: e.target.checked }))}
                  className="w-4 h-4 rounded border-stone-300 dark:border-stone-700 text-amber-700 focus:ring-amber-600 dark:bg-stone-800"
                />
                Include System Prompt
              </label>
            </div>
          </div>

          {/* Quick Preview Box */}
          <div>
            <label className="text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider block mb-2">
              Preview
            </label>
            <div className="bg-stone-900 text-stone-200 rounded-xl p-3 text-xs font-mono max-h-36 overflow-y-auto border border-stone-800 leading-relaxed whitespace-pre-wrap select-all">
              {getExportContent().slice(0, 500)}
              {getExportContent().length > 500 && '...\n[Content truncated for preview]'}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-stone-200 dark:border-stone-800 bg-stone-100/50 dark:bg-stone-900/50 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Copied to Clipboard
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-stone-500" />
                Copy Raw Content
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-medium bg-amber-700 hover:bg-amber-800 text-white shadow-sm transition-all focus:ring-2 focus:ring-amber-600 focus:ring-offset-2 dark:focus:ring-offset-stone-900 active:scale-[0.98]"
            >
              {selectedFormat === 'pdf' ? (
                <>
                  <Printer className="w-4 h-4" />
                  Print / Open PDF
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Download File
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
