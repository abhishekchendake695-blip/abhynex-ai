import type { Message, StreamChunk, ProviderId, Mode } from '@/lib/types';
import type { StreamChatConfig, KeyTestResult, StreamCallbacks } from '@/lib/providers/base';
import { PROVIDERS } from '@/lib/constants';

const TAVILY_MODELS = PROVIDERS.find((p) => p.id === 'tavily')?.models ?? ['tavily-search'];

/**
 * Tavily provider implementation for web search and research.
 * Uses direct fetch to Tavily REST API to ensure complete Edge Runtime compatibility
 * without relying on Node.js built-in modules ('net', 'module') used by the Tavily SDK.
 */
export const tavilyProvider = {
  id: 'tavily' as ProviderId,
  name: 'Tavily Search',
  description: 'AI-optimized web search engine designed for LLMs and RAG.',
  icon: 'globe',
  models: TAVILY_MODELS,

  async *streamChat(config: StreamChatConfig): AsyncIterable<StreamChunk> {
    const { apiKey, messages, mode } = config;
    const lastMessage = messages[messages.length - 1]?.content ?? '';

    yield { type: 'thinking', text: 'Searching the web via Tavily...' };

    try {
      const response = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          api_key: apiKey,
          query: lastMessage,
          search_depth: 'advanced',
          include_answer: true,
          max_results: 5,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Tavily API error: ${response.status} ${errText}`);
      }

      const data = await response.json();
      const answer = data.answer || 'No direct answer returned.';
      const results = data.results || [];

      let content = `### Tavily Search Results\n\n**Answer:**\n${answer}\n\n**Sources:**\n`;
      for (const res of results) {
        content += `- [${res.title}](${res.url}) - ${res.content?.slice(0, 150)}...\n`;
      }

      for (let i = 0; i < content.length; i += 20) {
        const chunk = content.slice(i, i + 20);
        yield { type: 'content', text: chunk };
        await new Promise((r) => setTimeout(r, 10));
      }

      yield { type: 'done' };
    } catch (error: any) {
      yield { type: 'error', text: error.message || 'Tavily search failed' };
    }
  },

  async testKey(apiKey: string): Promise<KeyTestResult> {
    const startTime = Date.now();
    try {
      const response = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          api_key: apiKey,
          query: 'ping',
          max_results: 1,
        }),
      });

      const latency = Date.now() - startTime;
      if (response.ok) {
        return { success: true, latency };
      } else {
        const err = await response.text();
        return { success: false, message: `Invalid API key or request (${response.status}): ${err}` };
      }
    } catch (error: any) {
      return { success: false, message: error.message || 'Network error testing Tavily key' };
    }
  },
};
