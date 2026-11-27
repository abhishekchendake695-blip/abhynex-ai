import { OpenAI } from 'openai';
import type { Message, StreamChunk, ProviderId, Mode } from '@/lib/types';
import type { StreamChatConfig, KeyTestResult, StreamCallbacks } from '@/lib/providers/base';
import { PROVIDERS } from '@/lib/constants';

const OPENROUTER_MODELS = PROVIDERS.find((p) => p.id === 'openrouter')?.models ?? [];

const getSystemPromptForMode = (mode: Mode, customPrompt?: string): string => {
  if (customPrompt) return customPrompt;

  const basePrompt = `You are ABHYNEX Ai, a high-level artificial intelligence developed to assist with advanced reasoning, coding, analysis, and research. You combine the warmth of a thoughtful companion with the precision of an expert engineer.`;

  switch (mode) {
    case 'coding':
      return `${basePrompt} You are operating in CODING mode. Provide clean, secure, efficient code with robust error handling and clear explanations.`;
    case 'reasoning':
      return `${basePrompt} You are operating in REASONING mode. Think step by step through complex problems before arriving at your conclusion.`;
    case 'default':
    default:
      return basePrompt;
  }
};

export const openrouterProvider = {
  id: 'openrouter' as ProviderId,
  name: 'OpenRouter',
  description: 'Access hundreds of AI models through OpenRouter unified routing API.',
  models: OPENROUTER_MODELS,

  async *streamChat(config: StreamChatConfig): AsyncIterable<StreamChunk> {
    const { apiKey, messages, modelId, mode, systemPrompt, temperature, maxTokens } = config;

    if (!apiKey) {
      yield { type: 'error', error: 'OpenRouter API key is missing. Please add it in settings.' };
      return;
    }

    const openai = new OpenAI({
      apiKey,
      baseURL: 'https://openrouter.ai/api/v1',
      defaultHeaders: {
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
        'X-Title': process.env.NEXT_PUBLIC_APP_NAME || 'ABHYNEX Ai',
      },
      dangerouslyAllowBrowser: true,
    });

    const sysPrompt = getSystemPromptForMode(mode, systemPrompt);
    const formattedMessages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      { role: 'system', content: sysPrompt },
      ...messages.map((m) => ({
        role: (m.role === 'tool' ? 'user' : m.role) as 'system' | 'user' | 'assistant',
        content: typeof m.content === 'string' ? m.content : JSON.stringify(m.content),
      })),
    ];

    try {
      const response = await openai.chat.completions.create({
        model: modelId,
        messages: formattedMessages,
        stream: true,
        temperature: temperature ?? 0.7,
        max_tokens: maxTokens,
      });

      for await (const chunk of response) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          yield { type: 'content', content };
        }
      }
      yield { type: 'done' };
    } catch (error: any) {
      yield { type: 'error', error: error?.message || 'Unknown OpenRouter streaming error' };
    }
  },

  async testKey(apiKey: string): Promise<KeyTestResult> {
    const startTime = Date.now();
    try {
      const openai = new OpenAI({
        apiKey,
        baseURL: 'https://openrouter.ai/api/v1',
        dangerouslyAllowBrowser: true,
      });
      await openai.models.list();
      return {
        success: true,
        message: 'OpenRouter API key is valid.',
        latency: Date.now() - startTime,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error?.message || 'Invalid OpenRouter API key.',
      };
    }
  },
};
