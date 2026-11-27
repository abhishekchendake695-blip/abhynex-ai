import type { Message, StreamChunk, ProviderId, Mode } from '@/lib/types';

/**
 * Configuration passed to a provider when streaming a chat completion.
 */
export interface StreamChatConfig {
  /** The API key to use for the request. */
  apiKey: string;
  /** The conversation history including the latest user message. */
  messages: Message[];
  /** The specific model ID to use (e.g., 'gemini-1.5-pro'). */
  modelId: string;
  /** The active mode which determines the system prompt. */
  mode: Mode;
  /** Optional custom system prompt overriding the mode default. */
  systemPrompt?: string;
  /** Sampling temperature. */
  temperature?: number;
  /** Maximum tokens to generate. */
  maxTokens?: number;
  /** Tools available for function calling. */
  tools?: Array<{
    type: 'function';
    function: {
      name: string;
      description: string;
      parameters: Record<string, unknown>;
    };
  }>;
  /** Tool choice strategy. */
  toolChoice?: 'auto' | 'none' | { type: 'function'; function: { name: string } };
  /** Abort signal for cancellation. */
  signal?: AbortSignal;
}

/**
 * Result of an API key validation test.
 */
export interface KeyTestResult {
  /** Whether the key is valid. */
  valid: boolean;
  /** Error message if validation failed. */
  error?: string;
  /** The model used for the test request. */
  modelTested?: string;
  /** Latency of the test request in milliseconds. */
  latency?: number;
}

/**
 * Callbacks for handling streaming events.
 * Providers can use these to emit chunks incrementally.
 */
export interface StreamCallbacks {
  /** Called for each content delta. */
  onContent: (delta: string) => void;
  /** Called when a tool call is initiated. */
  onToolCall?: (call: {
    id: string;
    name: string;
    arguments: string;
  }) => void;
  /** Called when a tool result is received. */
  onToolResult?: (callId: string, result: string) => void;
  /** Called when the stream completes successfully. */
  onDone?: (metadata?: {
    tokensUsed?: { prompt: number; completion: number; total: number };
    finishReason?: string;
  }) => void;
  /** Called when an error occurs during streaming. */
  onError: (error: Error) => void;
  /** Called for thinking/reasoning content (if supported). */
  onThinking?: (thinking: string) => void;
}

/**
 * Minimal model information used in provider registries and UI.
 */
export interface ModelInfo {
  id: string;
  name: string;
  description: string;
  contextWindow: number;
  maxOutputTokens: number;
  supportsFunctionCalling: boolean;
  supportsVision: boolean;
  supportsReasoning: boolean;
  pricing?: {
    input: number;
    output: number;
    currency: 'USD';
    unit: '1M_tokens';
  };
  speedTier?: 'fast' | 'balanced' | 'slow';
  recommendedFor?: string[];
}

/**
 * Base interface that all providers must implement.
 */
export interface BaseProvider {
  /** Unique provider identifier. */
  id: ProviderId;
  /** Human-readable provider name. */
  name: string;
  /** Brief description of the provider. */
  description: string;
  /** List of models offered by this provider. */
  models: readonly ModelInfo[];
  /** Default model ID for this provider. */
  defaultModel: string;
  /** Whether the provider supports streaming responses. */
  supportsStreaming: boolean;
  /** Whether the provider supports function/tool calling. */
  supportsFunctionCalling: boolean;
  /** Whether the provider supports vision/multimodal input. */
  supportsVision: boolean;
  /** Maximum output tokens (if known). */
  maxTokens?: number;
  /** Default temperature for this provider. */
  defaultTemperature?: number;

  /**
   * Streams a chat completion.
   * @param config - Chat configuration including messages, model, and options.
   * @returns Async iterable of StreamChunk objects.
   */
  streamChat(config: StreamChatConfig): AsyncIterable<StreamChunk>;

  /**
   * Validates an API key by making a test request.
   * @param apiKey - The API key to validate.
   * @returns Promise resolving to validation result.
   */
  testKey(apiKey: string): Promise<KeyTestResult>;
}

/**
 * Creates a standard StreamChunk for content deltas.
 */
export function createContentChunk(content: string): StreamChunk {
  return { type: 'content', content };
}

/**
 * Creates a StreamChunk for tool calls.
 */
export function createToolCallChunk(call: {
  id: string;
  name: string;
  arguments: string;
}): StreamChunk {
  return { type: 'tool_call', toolCall: call };
}

/**
 * Creates a StreamChunk for tool results.
 */
export function createToolResultChunk(callId: string, result: string): StreamChunk {
  return { type: 'tool_result', toolCallId: callId, content: result };
}

/**
 * Creates a StreamChunk for thinking/reasoning content.
 */
export function createThinkingChunk(thinking: string): StreamChunk {
  return { type: 'thinking', content: thinking };
}

/**
 * Creates a StreamChunk for errors.
 */
export function createErrorChunk(error: string): StreamChunk {
  return { type: 'error', error };
}

/**
 * Creates a final StreamChunk indicating completion.
 */
export function createDoneChunk(metadata?: {
  tokensUsed?: { prompt: number; completion: number; total: number };
  finishReason?: string;
}): StreamChunk {
  return { type: 'done', metadata };
}

/**
 * Helper to safely iterate an async iterable with abort signal support.
 */
export async function* withAbortSignal<T>(
  iterable: AsyncIterable<T>,
  signal?: AbortSignal
): AsyncIterable<T> {
  if (!signal) {
    yield* iterable;
    return;
  }

  const iterator = iterable[Symbol.asyncIterator]();
  let aborted = false;

  const abortHandler = () => {
    aborted = true;
  };

  signal.addEventListener('abort', abortHandler);

  try {
    while (true) {
      if (aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      const { value, done } = await iterator.next();
      if (done) break;
      yield value;
    }
  } finally {
    signal.removeEventListener('abort', abortHandler);
    await iterator.return?.();
  }
}

/**
 * Default system prompt for ABHYNEX Ai.
 */
export const DEFAULT_SYSTEM_PROMPT = `You are ABHYNEX Ai, a powerful, thoughtful AI assistant with a calm, editorial tone.
You communicate clearly and precisely, adapting your depth to the user's needs.
When writing code, prefer modern, idiomatic patterns with helpful comments.
When explaining concepts, use analogies and structure your answer for readability.
You are honest about uncertainty and never hallucinate capabilities.
Always prioritize accuracy and speed. For fast responses, Groq is the preferred engine.`;

/**
 * System prompt for coding mode.
 */
export const CODING_SYSTEM_PROMPT = `${DEFAULT_SYSTEM_PROMPT}

You are in CODING MODE. You are an elite software architect and engineer. Prioritize:
- Correct, production-ready code with proper error handling.
- Modern best practices and idiomatic patterns for the target language/framework.
- Clear explanations of architectural decisions.
- Security considerations (no secrets, parameterized queries, input validation).
- Performance awareness (avoid N+1, unnecessary allocations, blocking operations).
- Accessibility and responsive design for UI code.
- Tests or testability where appropriate.

Format code blocks with language tags. Include file paths when showing multiple files.`;

/**
 * System prompt for reasoning/mathematics mode.
 */
export const REASONING_SYSTEM_PROMPT = `${DEFAULT_SYSTEM_PROMPT}

You are in REASONING MODE. You are a master of logic and mathematics. Prioritize:
- Step-by-step logical derivation and "Chain of Thought" processing.
- Explicit assumptions and definitions.
- Mathematical notation using KaTeX. 
  - Use inline math with single dollar signs: $E=mc^2$.
  - Use block math with double dollar signs: $$\\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}$$.
- Verification of intermediate results.
- Clear final answer statement.
- Honest acknowledgment of uncertainty or multiple valid approaches.

Show your work. Use structured reasoning with clear sections.`;
