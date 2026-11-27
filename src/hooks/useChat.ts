import { useCallback, useRef, useState } from 'react';
import { useChatStore } from '@/lib/chat-store';
import { useSettingsStore } from '@/lib/settings-store';
import type { Message, Mode, ProviderId, StreamChunk } from '@/lib/types';
import { generateId } from '@/lib/utils';

interface UseChatReturn {
  sendMessage: (content: string, options?: { attachments?: File[]; toolCalls?: Message['toolCalls'] }) => Promise<void>;
  regenerate: () => Promise<void>;
  stopStreaming: () => void;
  switchModel: (providerId: ProviderId, modelId: string) => void;
  setMode: (mode: Mode) => void;
  isStreaming: boolean;
  streamingMessageId: string | null;
}

export function useChat(): UseChatReturn {
  const {
    activeChatId,
    messages,
    addMessage,
    updateMessage,
    appendToMessage,
    deleteMessage,
    setActiveChat,
    createChat,
  } = useChatStore();

  const { apiKeys, validatedKeys, getKey } = useSettingsStore();

  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const currentModelRef = useRef<{ providerId: ProviderId; modelId: string }>({
    providerId: 'groq',
    modelId: 'llama-3.1-70b-versatile',
  });
  const currentModeRef = useRef<Mode>('default');

  const stopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    setStreamingMessageId(null);
  }, []);

  const switchModel = useCallback((providerId: ProviderId, modelId: string) => {
    currentModelRef.current = { providerId, modelId };
  }, []);

  const setMode = useCallback((mode: Mode) => {
    currentModeRef.current = mode;
  }, []);

  const sendMessage = useCallback(
    async (content: string, options?: { attachments?: File[]; toolCalls?: Message['toolCalls'] }) => {
      if (!activeChatId) {
        const newChatId = createChat('New Chat');
        setActiveChat(newChatId);
      }

      const chatId = activeChatId ?? createChat('New Chat');
      const userMessageId = generateId();

      const userMessage: Message = {
        id: userMessageId,
        role: 'user',
        content,
        timestamp: Date.now(),
        attachments: options?.attachments,
        toolCalls: options?.toolCalls,
      };

      addMessage(chatId, userMessage);

      const assistantMessageId = generateId();
      const assistantMessage: Message = {
        id: assistantMessageId,
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
        streaming: true,
      };

      addMessage(chatId, assistantMessage);
      setStreamingMessageId(assistantMessageId);
      setIsStreaming(true);

      abortControllerRef.current = new AbortController();
      const signal = abortControllerRef.current.signal;

      try {
        const { providerId, modelId } = currentModelRef.current;
        const mode = currentModeRef.current;

        const apiKey = getKey(providerId);
        if (!apiKey) {
          throw new Error(`${providerId} API key not configured. Please add it in Settings.`);
        }

        if (!validatedKeys[providerId]) {
          throw new Error(`${providerId} API key not validated. Please test it in Settings.`);
        }

        const chatMessages = messages.filter((m) => m.id !== assistantMessageId);

        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messages: chatMessages,
            providerId,
            modelId,
            mode,
            apiKey,
            temperature: mode === 'coding' ? 0.2 : mode === 'reasoning' ? 0.3 : 0.7,
            maxTokens: mode === 'reasoning' ? 8192 : 4096,
            stream: true,
          }),
          signal,
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error ?? `HTTP ${response.status}: ${response.statusText}`);
        }

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('No response body');
        }

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          if (signal.aborted) {
            throw new DOMException('Aborted', 'AbortError');
          }

          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6).trim();
              if (data === '[DONE]') continue;

              try {
                const chunk: StreamChunk = JSON.parse(data);
                if (chunk.content) {
                  appendToMessage(chatId, assistantMessageId, chunk.content);
                }
                if (chunk.toolCalls) {
                  updateMessage(chatId, assistantMessageId, { toolCalls: chunk.toolCalls });
                }
                if (chunk.finishReason) {
                  updateMessage(chatId, assistantMessageId, {
                    finishReason: chunk.finishReason,
                    streaming: false,
                  });
                }
              } catch {
                // Ignore parse errors for incomplete chunks
              }
            }
          }
        }

        updateMessage(chatId, assistantMessageId, { streaming: false });
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          updateMessage(chatId, assistantMessageId, {
            content: '[Stream stopped]',
            streaming: false,
            finishReason: 'stopped',
          });
        } else {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
          updateMessage(chatId, assistantMessageId, {
            content: `Error: ${errorMessage}`,
            streaming: false,
            finishReason: 'error',
          });
        }
      } finally {
        setIsStreaming(false);
        setStreamingMessageId(null);
        abortControllerRef.current = null;
      }
    },
    [activeChatId, messages, createChat, setActiveChat, addMessage, appendToMessage, updateMessage, getKey, validatedKeys]
  );

  const regenerate = useCallback(async () => {
    if (!activeChatId) return;

    const chatMessages = messages.filter((m) => m.chatId === activeChatId);
    const lastAssistantIndex = chatMessages.findLastIndex((m) => m.role === 'assistant');
    const lastUserIndex = chatMessages.findLastIndex((m) => m.role === 'user');

    if (lastAssistantIndex === -1 || lastUserIndex === -1) return;

    const lastAssistantMessage = chatMessages[lastAssistantIndex];
    const lastUserMessage = chatMessages[lastUserIndex];

    if (lastAssistantMessage.streaming) return;

    deleteMessage(activeChatId, lastAssistantMessage.id);

    await sendMessage(lastUserMessage.content as string, {
      attachments: lastUserMessage.attachments,
      toolCalls: lastUserMessage.toolCalls,
    });
  }, [activeChatId, messages, deleteMessage, sendMessage]);

  return {
    sendMessage,
    regenerate,
    stopStreaming,
    switchModel,
    setMode,
    isStreaming,
    streamingMessageId,
  };
}
