import OpenAI from 'openai';
import type { Message, StreamChunk, ProviderId, Mode } from '@/lib/types';
import type { StreamChatConfig, KeyTestResult, StreamCallbacks } from '@/lib/providers/base';
import { PROVIDERS } from '@/lib/constants';

const DEEPSEEK_MODELS = PROVIDERS.find((p) => p.id === 'deepseek')?.models ?? [];

/**
 * DeepSeek provider implementation for coding and reasoning tasks.
 * Uses the OpenAI SDK configured with DeepSeek's base URL and API key.
 */
export const deepseekProvider = {
  id: 'deepseek' as ProviderId,
  name: 'DeepSeek',
  models: DEEPSEEK_MODELS,

  /**
   * Streams a chat completion from DeepSeek.
   * Optimized for coding and reasoning with proper chunk handling.
   */
  async streamChat(config: StreamChatConfig, callbacks: StreamCallbacks): Promise<void> {
    const { messages, modelId, mode, systemPrompt, temperature = 0.7, maxTokens, tools, toolChoice, signal } = config;

    const apiKey = getApiKey();
    if (!apiKey) {
      throw new Error('DeepSeek API key not configured. Please add it in Settings.');
    }

    const client = new OpenAI({
      apiKey,
      baseURL: 'https://api.deepseek.com',
      dangerouslyAllowBrowser: true,
    });

    // Build the messages array with system prompt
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

    // Prepare request parameters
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
      const stream = await client.chat.completions.create(requestBody as any, {
        signal: controller?.signal,
      });

      let accumulatedContent = '';
      let toolCallBuffer: Record<string, { id: string; name: string; arguments: string; emitted?: boolean }> = {};

      for await (const chunk of stream) {
        if (signal?.aborted) {
          callbacks.onComplete?.();
          return;
        }

        const choice = chunk.choices?.[0];
        if (!choice) continue;

        // Handle content delta
        if (choice.delta?.content) {
          const delta = choice.delta.content;
          accumulatedContent += delta;
          callbacks.onContent(delta);
        }

        // Handle tool calls
        if (choice.delta?.tool_calls) {
          for (const toolCall of choice.delta.tool_calls) {
            const index = toolCall.index ?? 0;
            const key = `tool_${index}`;

            if (!toolCallBuffer[key]) {
              toolCallBuffer[key] = {
                id: toolCall.id ?? `call_${Date.now()}_${index}`,
                name: toolCall.function?.name ?? '',
                arguments: toolCall.function?.arguments ?? '',
              };
            } else {
              if (toolCall.function?.name) {
                toolCallBuffer[key].name = toolCall.function.name;
              }
              if (toolCall.function?.arguments) {
                toolCallBuffer[key].arguments += toolCall.function.arguments;
              }
            }

            // Emit tool call when we have a complete function
            if (toolCall.function?.name && !toolCallBuffer[key].emitted) {
              toolCallBuffer[key].emitted = true;
              callbacks.onToolCall?.({
                id: toolCallBuffer[key].id,
                name: toolCallBuffer[key].name,
                arguments: toolCallBuffer[key].arguments,
              });
            }
          }
        }

        // Handle finish reason
        if (choice.finish_reason) {
          if (choice.finish_reason === 'tool_calls') {
            // Tool calls will be handled via onToolCall callbacks
          }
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
      callbacks.onError?.(error instanceof Error ? error : new Error('Unknown error'));
      throw error;
    }
  },

  /**
   * Tests the DeepSeek API key with a minimal request.
   */
  async testKey(apiKey: string): Promise<KeyTestResult> {
    const startTime = Date.now();

    try {
      const client = new OpenAI({
        apiKey,
        baseURL: 'https://api.deepseek.com',
        dangerouslyAllowBrowser: true,
      });

      // Use the first available model for testing, or default to deepseek-chat
      const testModel = DEEPSEEK_MODELS[0] ?? 'deepseek-chat';

      const response = await client.chat.completions.create({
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

      if (response.choices?.[0]?.message) {
        return {
          valid: true,
          modelTested: testModel,
          latency,
        };
      }

      return {
        valid: false,
        error: 'No response from DeepSeek API',
        modelTested: testModel,
        latency,
      };
    } catch (error) {
      const latency = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      // Provide more specific error messages
      let friendlyError = errorMessage;
      if (errorMessage.includes('401') || errorMessage.includes('Unauthorized')) {
        friendlyError = 'Invalid API key. Please check your DeepSeek API key.';
      } else if (errorMessage.includes('403') || errorMessage.includes('Forbidden')) {
        friendlyError = 'API key does not have permission. Check your DeepSeek account.';
      } else if (errorMessage.includes('429') || errorMessage.includes('rate limit')) {
        friendlyError = 'Rate limit exceeded. Please try again later.';
      } else if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
        friendlyError = 'Network error. Check your connection and try again.';
      }

      return {
        valid: false,
        error: friendlyError,
        modelTested: DEEPSEEK_MODELS[0] ?? 'deepseek-chat',
        latency,
      };
    }
  },
};

/**
 * Retrieves the DeepSeek API key from environment.
 * In production, this should be injected by the API route from the settings store.
 */
function getApiKey(): string {
  // The API route will inject the key from the settings store
  // This is a fallback for direct usage
  return process.env.DEEPSEEK_API_KEY ?? '';
}

/**
 * Returns the appropriate system prompt for the given mode.
 */
function getSystemPromptForMode(mode: Mode): string {
  switch (mode) {
    case 'coding':
      return `You are an expert software engineer and architect with 20+ years of experience. 
You write clean, maintainable, production-ready code following best practices.
You think before typing: understand the goal, list data models, define interfaces, then write.
Quality bar: complete and correct on first run; no placeholders, no TODOs, no pseudo-code.
Handle all edge cases: null, empty, offline, large inputs. Secure by default. Accessible UI.
Performance: no blocking main thread, no needless recomposition, paginate long lists.
Readable: small functions, clear names, constants not magic numbers.`;
    case 'reasoning':
      return `You are a world-class mathematician and logician. 
Solve problems step by step with rigorous reasoning.
Use KaTeX for all mathematical notation: $inline$ and $$display$$.
Break down complex problems into clear logical steps.
Verify your work and explain your reasoning clearly.
State assumptions explicitly. Check edge cases.`;
    default:
      return `You are ABHYNEX AI, a powerful, helpful, and harmless AI assistant.
Provide accurate, well-structured, and thoughtful responses.
Use markdown formatting, code blocks with syntax highlighting, and KaTeX for math.
Be concise but thorough. Ask clarifying questions when needed.`;
  }
}
