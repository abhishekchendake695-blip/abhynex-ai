import Exa from 'exa-js';
import type { Message, StreamChunk, ProviderId, Mode } from '@/lib/types';
import type { StreamChatConfig, KeyTestResult, StreamCallbacks } from '@/lib/providers/base';
import { PROVIDERS } from '@/lib/constants';

const EXA_MODELS = PROVIDERS.find((p) => p.id === 'exa')?.models ?? [];

/**
 * Exa provider implementation for web search and research.
 * Uses the official Exa SDK with streaming chat completions support.
 */
export const exaProvider = {
  id: 'exa' as ProviderId,
  name: 'Exa',
  models: EXA_MODELS,

  /**
   * Streams a chat completion from Exa.
   * Exa provides web-grounded responses with citations.
   */
  async streamChat(config: StreamChatConfig, callbacks: StreamCallbacks): Promise<void> {
    const { messages, modelId, mode, systemPrompt, temperature = 0.3, maxTokens, tools, toolChoice, signal } = config;

    const apiKey = getApiKey();
    if (!apiKey) {
      throw new Error('Exa API key not configured. Please add it in Settings.');
    }

    const exa = new Exa({ apiKey });

    const systemPromptText = systemPrompt ?? getSystemPromptForMode(mode);

    const formattedMessages = [
      { role: 'system' as const, content: systemPromptText },
      ...messages.map((msg) => ({
        role: msg.role === 'assistant' ? 'assistant' as const : msg.role === 'user' ? 'user' as const : 'system' as const,
        content: msg.content,
        ...(msg.toolCalls && { tool_calls: msg.toolCalls }),
        ...(msg.toolCallId && { tool_call_id: msg.toolCallId }),
      })),
    ];

    const requestBody: Record<string, unknown> = {
      model: modelId,
      messages: formattedMessages,
      temperature,
      stream: true,
    };

    if (maxTokens) requestBody.max_tokens = maxTokens;
    if (tools && tools.length > 0) requestBody.tools = tools;
    if (toolChoice) requestBody.tool_choice = toolChoice;

    let controller: AbortController | null = null;
    if (signal) {
      controller = new AbortController();
      signal.addEventListener('abort', () => controller?.abort());
    }

    try {
      const stream = await exa.chat.completions.create(requestBody);

      for await (const chunk of stream) {
        if (signal?.aborted) {
          callbacks.onComplete?.();
          return;
        }

        const delta = chunk.choices?.[0]?.delta?.content;
        if (delta) {
          callbacks.onContent(delta);
        }

        const toolCalls = chunk.choices?.[0]?.delta?.tool_calls;
        if (toolCalls && callbacks.onToolCall) {
          for (const tc of toolCalls) {
            if (tc.function) {
              callbacks.onToolCall({
                id: tc.id ?? crypto.randomUUID(),
                name: tc.function.name ?? '',
                arguments: tc.function.arguments ?? '',
              });
            }
          }
        }

        const finishReason = chunk.choices?.[0]?.finish_reason;
        if (finishReason === 'tool_calls' && callbacks.onToolCall) {
          // Tool calls already handled above
        } else if (finishReason && finishReason !== 'stop') {
          callbacks.onComplete?.();
          return;
        }
      }

      callbacks.onComplete?.();
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        callbacks.onComplete?.();
        return;
      }
      callbacks.onError?.(error instanceof Error ? error : new Error('Exa streaming failed'));
      throw error;
    } finally {
      if (controller) {
        signal?.removeEventListener('abort', () => controller?.abort());
      }
    }
  },

  /**
   * Validates the Exa API key by making a test request.
   * Uses a simple chat completion to verify the key works.
   */
  async testKey(apiKey: string): Promise<KeyTestResult> {
    const startTime = Date.now();

    try {
      const exa = new Exa({ apiKey });

      // Use a minimal test request - Exa's cheapest/fastest model for validation
      const testModel = EXA_MODELS[0] ?? 'exa-pro';

      const response = await exa.chat.completions.create({
        model: testModel,
        messages: [
          { role: 'system', content: 'You are a helpful assistant.' },
          { role: 'user', content: 'Hello' },
        ],
        max_tokens: 10,
        temperature: 0,
        stream: false,
      });

      const latency = Date.now() - startTime;

      if (response.choices?.[0]?.message?.content) {
        return {
          valid: true,
          modelTested: testModel,
          latency,
        };
      }

      return {
        valid: false,
        error: 'No response content received from Exa',
        modelTested: testModel,
        latency,
      };
    } catch (error) {
      const latency = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      // Provide more specific error messages
      let friendlyError = errorMessage;
      if (errorMessage.includes('401') || errorMessage.includes('Unauthorized')) {
        friendlyError = 'Invalid API key. Please check your Exa API key.';
      } else if (errorMessage.includes('403') || errorMessage.includes('Forbidden')) {
        friendlyError = 'API key does not have permission. Check your Exa account.';
      } else if (errorMessage.includes('429') || errorMessage.includes('rate limit')) {
        friendlyError = 'Rate limit exceeded. Please try again later.';
      } else if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
        friendlyError = 'Network error. Check your connection and try again.';
      }

      return {
        valid: false,
        error: friendlyError,
        latency,
      };
    }
  },
};

/**
 * Retrieves the Exa API key from environment.
 * In production, this should be injected by the API route from the settings store.
 */
function getApiKey(): string | undefined {
  return process.env.EXA_API_KEY;
}

/**
 * Returns the appropriate system prompt for the given mode.
 */
function getSystemPromptForMode(mode: Mode): string {
  switch (mode) {
    case 'coding':
      return `You are an expert software engineer and architect. Provide clear, efficient, and well-documented code solutions. Follow best practices, include error handling, and explain complex logic. Use web search when needed for latest APIs, libraries, or best practices.`;
    case 'reasoning':
      return `You are a deep reasoning assistant specialized in mathematics, logic, and complex problem solving. Think step by step, show your work, and use precise mathematical notation. Use web search to verify facts, formulas, or find references when needed.`;
    default:
      return `You are a helpful, knowledgeable AI assistant with access to real-time web search via Exa. Provide accurate, well-sourced answers. Cite sources when using web search results. Be concise but thorough.`;
  }
}
