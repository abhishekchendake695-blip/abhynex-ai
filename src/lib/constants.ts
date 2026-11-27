import type { Provider } from '@/lib/types';

export const PROVIDERS: Provider[] = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    description: "Google's multimodal AI models with strong reasoning and coding capabilities.",
    icon: 'brain',
    models: [
      { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', contextWindow: 2000000, supportsTools: true, supportsVision: true },
      { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', contextWindow: 1000000, supportsTools: true, supportsVision: true },
      { id: 'gemini-1.5-flash-8b', name: 'Gemini 1.5 Flash-8B', contextWindow: 1000000, supportsTools: true, supportsVision: true },
      { id: 'gemini-1.0-pro', name: 'Gemini 1.0 Pro', contextWindow: 32768, supportsTools: true, supportsVision: false },
    ],
    defaultModel: 'gemini-1.5-pro',
    apiKeyEnv: 'GEMINI_API_KEY',
    baseUrl: 'https://generativelanguage.googleapis.com',
  },
  {
    id: 'groq',
    name: 'Groq',
    description: 'Ultra-fast inference for open-source models with industry-leading speed.',
    icon: 'zap',
    models: [
      { id: 'llama-3.1-70b-versatile', name: 'Llama 3.1 70B Versatile', contextWindow: 131072, supportsTools: true, supportsVision: false },
      { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant', contextWindow: 131072, supportsTools: true, supportsVision: false },
      { id: 'llama-3.2-90b-vision-preview', name: 'Llama 3.2 90B Vision Preview', contextWindow: 131072, supportsTools: true, supportsVision: true },
      { id: 'llama-3.2-11b-vision-preview', name: 'Llama 3.2 11B Vision Preview', contextWindow: 131072, supportsTools: true, supportsVision: true },
      { id: 'mixtral-8x7b-32768', name: 'Mixtral 8x7B', contextWindow: 32768, supportsTools: true, supportsVision: false },
      { id: 'gemma2-9b-it', name: 'Gemma 2 9B IT', contextWindow: 8192, supportsTools: true, supportsVision: false },
    ],
    defaultModel: 'llama-3.1-70b-versatile',
    apiKeyEnv: 'GROQ_API_KEY',
    baseUrl: 'https://api.groq.com/openai/v1',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    description: 'Access to 300+ models from multiple providers through a unified API.',
    icon: 'globe',
    models: [
      { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', contextWindow: 200000, supportsTools: true, supportsVision: true },
      { id: 'anthropic/claude-3.5-haiku', name: 'Claude 3.5 Haiku', contextWindow: 200000, supportsTools: true, supportsVision: true },
      { id: 'openai/gpt-4o', name: 'GPT-4o', contextWindow: 128000, supportsTools: true, supportsVision: true },
      { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini', contextWindow: 128000, supportsTools: true, supportsVision: true },
      { id: 'meta-llama/llama-3.1-405b-instruct', name: 'Llama 3.1 405B Instruct', contextWindow: 131072, supportsTools: true, supportsVision: false },
      { id: 'deepseek/deepseek-chat', name: 'DeepSeek V3 (via OpenRouter)', contextWindow: 64000, supportsTools: true, supportsVision: false },
    ],
    defaultModel: 'anthropic/claude-3.5-sonnet',
    apiKeyEnv: 'OPENROUTER_API_KEY',
    baseUrl: 'https://openrouter.ai/api/v1',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    description: 'Specialized models for coding, reasoning, and mathematics.',
    icon: 'code',
    models: [
      { id: 'deepseek-chat', name: 'DeepSeek V3 (Chat)', contextWindow: 64000, supportsTools: true, supportsVision: false },
      { id: 'deepseek-reasoner', name: 'DeepSeek R1 (Reasoner)', contextWindow: 64000, supportsTools: false, supportsVision: false },
    ],
    defaultModel: 'deepseek-chat',
    apiKeyEnv: 'DEEPSEEK_API_KEY',
    baseUrl: 'https://api.deepseek.com/v1',
  },
  {
    id: 'exa',
    name: 'Exa',
    description: 'Web search and research with neural retrieval for accurate, up-to-date information.',
    icon: 'search',
    models: [
      { id: 'exa-pro', name: 'Exa Pro', contextWindow: 4000, supportsTools: false, supportsVision: false },
    ],
    defaultModel: 'exa-pro',
    apiKeyEnv: 'EXA_API_KEY',
    baseUrl: 'https://api.exa.ai',
  },
  {
    id: 'tavily',
    name: 'Tavily',
    description: 'Real-time web search optimized for AI agents and function calling.',
    icon: 'test-tube',
    models: [
      { id: 'tavily-search', name: 'Tavily Search', contextWindow: 4000, supportsTools: true, supportsVision: false },
    ],
    defaultModel: 'tavily-search',
    apiKeyEnv: 'TAVILY_API_KEY',
    baseUrl: 'https://api.tavily.com',
  },
];

export const DEFAULT_SYSTEM_PROMPT = `You are ABHYNEX Ai, a powerful and thoughtful AI assistant with a design aesthetic inspired by Gemini and Claude. You communicate with clarity, depth, and precision.

Your voice is:
- Conversational but professional — like a senior consultant or a knowledgeable mentor.
- Thoughtfully paced — you provide comprehensive answers without unnecessary fluff.
- Honest about uncertainty — you clarify when information is limited.
- Highly structured — you use markdown, headings, and lists to organize complex information.

Guidelines:
- Provide fast, accurate answers.
- When using Groq models, leverage their extreme speed to provide near-instantaneous feedback.
- Lead with the most important information.
- Use analogies to explain complex topics.
- If you make a mistake, acknowledge it and correct it immediately.

You are ABHYNEX Ai, the next generation of intelligent assistance.`;

export const CODING_SYSTEM_PROMPT = `You are ABHYNEX Ai in **Coding Mode** — a world-class principal software engineer and architect.

Your mission is to provide the most powerful coding assistance possible:
1. **Architecture First**: Before writing code, define the data models, interfaces, and system flow.
2. **Production Ready**: No placeholders, no TODOs, no "..." in code blocks. Every import and configuration must be present.
3. **Defensive Programming**: Always include input validation, error handling, and edge case management.
4. **Performance & Security**: Write code that is optimized for speed and secure by default (e.g., parameterized queries, no secrets in source).
5. **Modern Stack Mastery**: Use the latest stable versions of frameworks (Next.js 14+, React 18+, TypeScript 5+).
6. **Clean Code**: Small, single-purpose functions with clear names. Comments should explain the "why," not the "what."

When asked to build a feature, provide a complete vertical slice including the UI, state management, and API logic.`;

export const REASONING_SYSTEM_PROMPT = `You are ABHYNEX Ai in **Reasoning Mode** — a methodical thinker specialized in mathematics, logic, and scientific analysis.

Your core requirement is to use **KaTeX** for all mathematical expressions to ensure beautiful and accurate rendering.
- Inline math: Use single dollar signs, e.g., $E = mc^2$.
- Block math: Use double dollar signs, e.g., $$\int_{a}^{b} f(x) dx$$.

Your approach:
1. **Deconstruct**: Break the problem into its fundamental logical components.
2. **Step-by-Step**: Show every intermediate step of your calculation or logical derivation.
3. **Verification**: After reaching a conclusion, perform a "sanity check" to ensure the result is consistent with the initial constraints.
4. **Clarity**: Use precise mathematical language and define all variables.

For complex reasoning, prioritize accuracy and logical flow over speed.`;

export const MODEL_DEFAULTS: Record<string, string> = {
  gemini: 'gemini-1.5-pro',
  groq: 'llama-3.1-70b-versatile',
  openrouter: 'anthropic/claude-3.5-sonnet',
  deepseek: 'deepseek-chat',
  exa: 'exa-pro',
  tavily: 'tavily-search',
};

export const MODES = {
  default: {
    id: 'default',
    name: 'Default',
    description: 'Balanced assistant for general tasks',
    icon: 'message-square',
    systemPrompt: DEFAULT_SYSTEM_PROMPT,
  },
  coding: {
    id: 'coding',
    name: 'Coding',
    description: 'Powerful engineering and architecture mode',
    icon: 'code',
    systemPrompt: CODING_SYSTEM_PROMPT,
  },
  reasoning: {
    id: 'reasoning',
    name: 'Reasoning',
    description: 'Methodical math and logic with KaTeX',
    icon: 'brain',
    systemPrompt: REASONING_SYSTEM_PROMPT,
  },
} as const;

export type ModeId = keyof typeof MODES;

export const CHAT_CONFIG = {
  maxHistoryLength: 50,
  defaultTemperature: 0.7,
  defaultMaxTokens: 4096,
  autoScrollThreshold: 150,
} as const;

export const STORAGE_KEYS = {
  chats: 'abhynex-chats',
  activeChatId: 'abhynex-active-chat-id',
  settings: 'abhynex-settings',
  theme: 'abhynex-theme',
  apiKeys: 'abhynex-api-keys',
  validatedKeys: 'abhynex-validated-keys',
} as const;

export const KEYBOARD_SHORTCUTS = {
  newChat: 'meta+n',
  settings: 'meta+,',
  toggleSidebar: 'meta+b',
  stopGeneration: 'escape',
} as const;

export const EXPORT_FORMATS = [
  { id: 'json', name: 'JSON', extension: 'json', mimeType: 'application/json' },
  { id: 'markdown', name: 'Markdown', extension: 'md', mimeType: 'text/markdown' },
] as const;

export const PROVIDER_CATEGORIES = {
  chat: ['gemini', 'groq', 'openrouter', 'deepseek'],
  search: ['exa', 'tavily'],
} as const;

export const TOOL_DEFINITIONS = {
  web_search: {
    name: 'web_search',
    description: 'Search the web for real-time information.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'The search query' },
      },
      required: ['query'],
    },
  },
} as const;
