import { geminiProvider } from './gemini';
import { groqProvider } from './groq';
import { openrouterProvider } from './openrouter';
import { deepseekProvider } from './deepseek';
import { exaProvider } from './exa';
import { tavilyProvider } from './tavily';
import type { ProviderId, StreamChatConfig, StreamCallbacks, KeyTestResult, Provider } from '@/lib/types';

/**
 * Registry of all available providers.
 * Each provider implements the Provider interface.
 */
export const providers: Record<ProviderId, Provider> = {
  gemini: geminiProvider,
  groq: groqProvider,
  openrouter: openrouterProvider,
  deepseek: deepseekProvider,
  exa: exaProvider,
  tavily: tavilyProvider,
};

/**
 * List of all provider IDs in display order.
 */
export const PROVIDER_ORDER: ProviderId[] = [
  'gemini',
  'groq',
  'openrouter',
  'deepseek',
  'exa',
  'tavily',
];

/**
 * Retrieves a provider by its ID.
 * @param id - The provider ID
 * @returns The provider implementation or undefined if not found
 */
export function getProvider(id: ProviderId): Provider | undefined {
  return providers[id];
}

/**
 * Returns all registered providers as an array.
 * @returns Array of all provider implementations
 */
export function getAllProviders(): Provider[] {
  return PROVIDER_ORDER.map((id) => providers[id]).filter((p): p is Provider => !!p);
}

/**
 * Returns the list of models for a specific provider.
 * @param id - The provider ID
 * @returns Array of model IDs, or empty array if provider not found
 */
export function getModelsForProvider(id: ProviderId): string[] {
  const provider = providers[id];
  return provider?.models ?? [];
}

/**
 * Validates an API key for a specific provider by making a test request.
 * @param id - The provider ID
 * @param key - The API key to validate
 * @returns Promise resolving to KeyTestResult with validation status
 */
export async function validateProviderKey(id: ProviderId, key: string): Promise<KeyTestResult> {
  const provider = providers[id];
  if (!provider) {
    return { valid: false, error: `Provider '${id}' not found` };
  }

  if (!provider.testKey) {
    return { valid: false, error: `Provider '${id}' does not support key validation` };
  }

  try {
    return await provider.testKey(key);
  } catch (error) {
    return {
      valid: false,
      error: error instanceof Error ? error.message : 'Unknown validation error',
    };
  }
}

/**
 * Streams a chat completion using the specified provider.
 * This is a convenience wrapper that routes to the correct provider implementation.
 * @param providerId - The provider ID to use
 * @param config - Stream chat configuration
 * @param callbacks - Stream callbacks for handling chunks, tool calls, etc.
 * @returns Promise that resolves when streaming completes
 * @throws Error if provider not found or streaming fails
 */
export async function streamChat(
  providerId: ProviderId,
  config: StreamChatConfig,
  callbacks: StreamCallbacks
): Promise<void> {
  const provider = providers[providerId];
  if (!provider) {
    throw new Error(`Provider '${providerId}' not found`);
  }

  if (!provider.streamChat) {
    throw new Error(`Provider '${providerId}' does not support streaming chat`);
  }

  return provider.streamChat(config, callbacks);
}

/**
 * Checks if a provider supports function calling / tool use.
 * @param id - The provider ID
 * @returns True if the provider supports tools
 */
export function providerSupportsTools(id: ProviderId): boolean {
  const toolProviders: ProviderId[] = ['gemini', 'groq', 'openrouter', 'deepseek', 'exa', 'tavily'];
  return toolProviders.includes(id);
}

/**
 * Checks if a provider supports streaming responses.
 * @param id - The provider ID
 * @returns True if the provider supports streaming
 */
export function providerSupportsStreaming(id: ProviderId): boolean {
  const provider = providers[id];
  return !!provider?.streamChat;
}

/**
 * Gets the default model for a provider.
 * @param id - The provider ID
 * @returns The default model ID, or first available model, or empty string
 */
export function getDefaultModelForProvider(id: ProviderId): string {
  const models = getModelsForProvider(id);
  if (models.length === 0) return '';

  const defaults: Record<ProviderId, string> = {
    gemini: 'gemini-1.5-pro',
    groq: 'llama-3.1-70b-versatile',
    openrouter: 'anthropic/claude-3.5-sonnet',
    deepseek: 'deepseek-chat',
    exa: 'exa-pro',
    tavily: 'tavily-search',
  };

  const defaultModel = defaults[id];
  if (defaultModel && models.includes(defaultModel)) {
    return defaultModel;
  }

  return models[0] || '';
}

/**
 * Gets provider metadata for UI display.
 * @param id - The provider ID
 * @returns Object with display name, description, and capabilities
 */
export function getProviderMetadata(id: ProviderId) {
  const provider = providers[id];
  if (!provider) return null;

  const metadata: Record<ProviderId, { description: string; capabilities: string[] }> = {
    gemini: {
      description: "Google's multimodal AI models with strong reasoning and coding capabilities",
      capabilities: ['streaming', 'tools', 'vision', 'long-context', 'multimodal'],
    },
    groq: {
      description: 'Ultra-fast inference on open-source models (Llama, Mixtral, Gemma)',
      capabilities: ['streaming', 'tools', 'ultra-fast', 'open-source'],
    },
    openrouter: {
      description: 'Access to 100+ models from multiple providers through a single API',
      capabilities: ['streaming', 'tools', 'multi-provider', 'model-variety'],
    },
    deepseek: {
      description: 'Specialized models for coding and mathematical reasoning',
      capabilities: ['streaming', 'tools', 'coding', 'reasoning', 'math'],
    },
    exa: {
      description: 'Web search and research with grounded answers and citations',
      capabilities: ['streaming', 'tools', 'web-search', 'citations', 'research'],
    },
    tavily: {
      description: 'Real-time web search optimized for AI agents and RAG',
      capabilities: ['tools', 'web-search', 'news-search', 'rag-optimized'],
    },
  };

  return {
    id: provider.id,
    name: provider.name,
    models: provider.models,
    defaultModel: getDefaultModelForProvider(id),
    supportsStreaming: providerSupportsStreaming(id),
    supportsTools: providerSupportsTools(id),
    ...metadata[id],
  };
}

/**
 * Type guard to check if a string is a valid ProviderId.
 * @param id - String to check
 * @returns True if valid provider ID
 */
export function isValidProviderId(id: string): id is ProviderId {
  return id in providers;
}
