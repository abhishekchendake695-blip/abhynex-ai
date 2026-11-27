import { Groq } from 'groq-sdk';
import type { Message, StreamChunk, ProviderId, Mode } from '@/lib/types';
import type { StreamChatConfig, KeyTestResult, StreamCallbacks } from '@/lib/providers/base';
import { PROVIDERS } from '@/lib/constants';

const GROQ_MODELS = PROVIDERS.find((p) => p.id === 'groq')?.models ?? [];

/**
 * Groq provider implementation optimized for ultra-fast inference.
 * Uses the official Groq SDK with streaming support and function calling.
 */
export const groqProvider = {
  id: 'groq' as ProviderId,
  name: 'Groq',
  models: GROQ_MODELS,

  /**
   * Streams a chat completion from Groq.
   * Optimized for minimal latency with proper chunk handling.
   */
  async streamChat(config: StreamChatConfig, callbacks: StreamCallbacks): Promise<void> {
    const { messages, modelId, mode, systemPrompt, temperature = 0.7, maxTokens, tools, toolChoice, signal } = config;

    // Get API key from settings store (will be injected by the API route)
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error('Groq API key not configured. Please add it in Settings.');
    }

    const groq = new Groq({ apiKey, dangerouslyAllowBrowser: true });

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
    const requestParams: Record<string, unknown> = {
      model: modelId,
      messages: formattedMessages,
      temperature,
      stream: true,
    };

    if (maxTokens) {
      requestParams.max_tokens = maxTokens;
    }

    if (tools && tools.length > 0) {
      requestParams.tools = tools;
      requestParams.tool_choice = toolChoice ?? 'auto';
    }

    try {
      const stream = await groq.chat.completions.create(requestParams);

      let accumulatedContent = '';
      let currentToolCall: { id: string; name: string; arguments: string } | null = null;
      let toolCallBuffer = '';

      for await (const chunk of stream) {
        // Check for abort signal
        if (signal?.aborted) {
          break;
        }

        const choice = chunk.choices[0];
        if (!choice) continue;

        const delta = choice.delta;

        // Handle content delta
        if (delta.content) {
          accumulatedContent += delta.content;
          callbacks.onContent(delta.content);
        }

        // Handle tool calls
        if (delta.tool_calls && delta.tool_calls.length > 0) {
          for (const toolCall of delta.tool_calls) {
            if (toolCall.index === 0) {
              // New tool call started
              if (currentToolCall && callbacks.onToolCall) {
                callbacks.onToolCall(currentToolCall);
              }
              currentToolCall = {
                id: toolCall.id ?? `call_${Date.now()}`,
                name: toolCall.function?.name ?? '',
                arguments: toolCall.function?.arguments ?? '',
              };
              toolCallBuffer = currentToolCall.arguments;
            } else if (currentToolCall) {
              // Continuation of current tool call
              if (toolCall.function?.arguments) {
                toolCallBuffer += toolCall.function.arguments;
                currentToolCall.arguments = toolCallBuffer;
              }
            }
          }
        }

        // Handle finish reason
        if (choice.finish_reason === 'tool_calls' && currentToolCall && callbacks.onToolCall) {
          callbacks.onToolCall(currentToolCall);
          currentToolCall = null;
          toolCallBuffer = '';
        }
      }

      // Emit any remaining tool call
      if (currentToolCall && callbacks.onToolCall) {
        callbacks.onToolCall(currentToolCall);
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        // Graceful cancellation, don't throw
        return;
      }
      throw new Error(`Groq streaming error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  },

  /**
   * Tests the Groq API key with a minimal request.
   * Uses the fastest model (llama-3.1-8b-instant) for quick validation.
   */
  async testKey(apiKey: string): Promise<KeyTestResult> {
    const startTime = Date.now();
    const testModel = 'llama-3.1-8b-instant';

    try {
      const groq = new Groq({ apiKey, dangerouslyAllowBrowser: true });

      // Minimal test request - just a single token completion
      const completion = await groq.chat.completions.create({
        model: testModel,
        messages: [{ role: 'user', content: 'Hi' }],
        max_tokens: 5,
        temperature: 0,
        stream: false,
      });

      const latency = Date.now() - startTime;
      const content = completion.choices[0]?.message?.content ?? '';

      return {
        valid: true,
        modelTested: testModel,
        latency,
        error: content ? undefined : 'Empty response from API',
      };
    } catch (error) {
      const latency = Date.now() - startTime;
      let errorMessage = 'Invalid API key or network error';

      if (error instanceof Error) {
        if (error.message.includes('401') || error.message.includes('unauthorized')) {
          errorMessage = 'Invalid API key';
        } else if (error.message.includes('429')) {
          errorMessage = 'Rate limited - key may be valid but quota exceeded';
        } else if (error.message.includes('network') || error.message.includes('fetch')) {
          errorMessage = 'Network error - check connection';
        } else {
          errorMessage = error.message;
        }
      }

      return {
        valid: false,
        error: errorMessage,
        modelTested: testModel,
        latency,
      };
    }
  },
};

/**
 * Returns the appropriate system prompt for the given mode.
 */
function getSystemPromptForMode(mode: Mode): string {
  switch (mode) {
    case 'coding':
      return `You are an expert software engineer and architect. Write clean, efficient, production-ready code. Follow best practices: proper error handling, type safety, security, performance. Explain complex decisions. Use modern language features and patterns.`;
    case 'reasoning':
      return `You are a deep reasoning engine. Think step-by-step. Break down complex problems. Show your work. Use mathematical notation when appropriate. Verify your conclusions. Be precise and rigorous.`;
    default:
      return `You are ABHYNEX AI, a helpful, harmless, and honest AI assistant. Provide clear, accurate, and concise responses. Be conversational but professional.`;
  }
}

/**
 * Groq-specific model capabilities for UI hints.
 */
export const groqModelCapabilities: Record<string, { speed: 'ultra' | 'fast' | 'balanced'; bestFor: string[] }> = {
  'llama-3.1-8b-instant': { speed: 'ultra', bestFor: ['quick answers', 'simple tasks', 'high throughput'] },
  'llama-3.1-70b-versatile': { speed: 'fast', bestFor: ['complex reasoning', 'coding', 'analysis', 'creative writing'] },
  'llama-3.2-11b-vision-preview': { speed: 'fast', bestFor: ['image analysis', 'visual reasoning', 'OCR', 'chart reading'] },
  'llama-3.2-90b-vision-preview': { speed: 'balanced', bestFor: ['complex vision tasks', 'detailed image understanding', 'multi-image reasoning'] },
};

/**
 * Estimated tokens per second for each model (rough benchmarks).
 * Used for UI speed indicators.
 */
export const groqModelSpeed: Record<string, number> = {
  'llama-3.1-8b-instant': 800,
  'llama-3.1-70b-versatile': 300,
  'llama-3.2-11b-vision-preview': 250,
  'llama-3.2-90b-vision-preview': 150,
};
