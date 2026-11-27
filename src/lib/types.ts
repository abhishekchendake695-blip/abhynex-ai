export type ProviderId =
  | 'gemini'
  | 'groq'
  | 'openrouter'
  | 'deepseek'
  | 'exa'
  | 'tavily';

export type Mode = 'default' | 'coding' | 'reasoning';

export type Theme = 'light' | 'dark' | 'system';

export type MessageRole = 'user' | 'assistant' | 'system' | 'tool';

export type StreamChunkType =
  | 'content'
  | 'tool_call'
  | 'tool_result'
  | 'error'
  | 'done'
  | 'thinking';

export interface Provider {
  id: ProviderId;
  name: string;
  description: string;
  models: Model[];
  streamChat: (config: StreamChatConfig) => AsyncIterable<StreamChunk>;
  testKey: (apiKey: string) => Promise<KeyTestResult>;
  supportsStreaming: boolean;
  supportsFunctionCalling: boolean;
  supportsVision: boolean;
  maxTokens?: number;
  defaultTemperature?: number;
}

export interface Model {
  id: string;
  name: string;
  description: string;
  providerId: ProviderId;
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

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: number;
  modelId?: string;
  providerId?: ProviderId;
  mode?: Mode;
  toolCalls?: ToolCall[];
  toolCallId?: string;
  toolName?: string;
  isStreaming?: boolean;
  error?: string;
  thinking?: string;
  metadata?: MessageMetadata;
}

export interface MessageMetadata {
  tokensUsed?: {
    prompt: number;
    completion: number;
    total: number;
  };
  latency?: number;
  tokensPerSecond?: number;
  finishReason?: 'stop' | 'length' | 'tool_calls' | 'content_filter' | 'error';
  systemPrompt?: string;
  temperature?: number;
  reasoningSteps?: ReasoningStep[];
}

export interface Chat {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messageCount: number;
  mode: Mode;
  modelId: string;
  providerId: ProviderId;
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  isPinned?: boolean;
  tags?: string[];
}

export interface Settings {
  theme: Theme;
  apiKeys: Record<ProviderId, string>;
  validatedKeys: Record<ProviderId, APIKeyStatus>;
  defaultProvider: ProviderId;
  defaultModel: string;
  defaultMode: Mode;
  temperature: number;
  maxTokens: number;
  autoScroll: boolean;
  showThinking: boolean;
  enableFunctionCalling: boolean;
  language: string;
  fontSize: 'small' | 'medium' | 'large';
  compactMode: boolean;
  sidebarWidth: number;
  editorHeight: number;
}

export interface APIKeyStatus {
  providerId: ProviderId;
  valid: boolean;
  lastTested: number;
  latency: number;
  error?: string;
  modelTested?: string;
}

export interface KeyTestResult {
  valid: boolean;
  error?: string;
  modelTested?: string;
  latency?: number;
}

export interface Tool {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface ToolResult {
  toolCallId: string;
  toolName: string;
  content: string;
  isError?: boolean;
}

export interface FunctionCall {
  name: string;
  arguments: Record<string, unknown>;
  id?: string;
}

export interface StreamChunk {
  type: StreamChunkType;
  content?: string;
  toolCall?: ToolCall;
  toolResult?: ToolResult;
  error?: string;
  thinking?: string;
  metadata?: StreamMetadata;
}

export interface StreamMetadata {
  tokensUsed?: {
    prompt: number;
    completion: number;
    total: number;
  };
  finishReason?: 'stop' | 'length' | 'tool_calls' | 'content_filter' | 'error';
  modelId?: string;
  providerId?: ProviderId;
  latency?: number;
  tokensPerSecond?: number;
}

export interface StreamChatConfig {
  messages: Message[];
  providerId: ProviderId;
  modelId: string;
  mode: Mode;
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  tools?: Tool[];
  toolChoice?: 'auto' | 'none' | { type: 'function'; function: { name: string } };
  signal?: AbortSignal;
  onChunk?: (chunk: StreamChunk) => void;
  onToolCall?: (toolCall: ToolCall) => void;
  onToolResult?: (toolResult: ToolResult) => void;
  onError?: (error: Error) => void;
  onComplete?: (metadata: StreamMetadata) => void;
}

export interface ProviderConfig {
  apiKey: string;
  baseURL?: string;
  organization?: string;
  headers?: Record<string, string>;
  timeout?: number;
  maxRetries?: number;
}

export interface StreamCallbacks {
  onChunk?: (chunk: StreamChunk) => void;
  onToolCall?: (toolCall: ToolCall) => void;
  onToolResult?: (toolResult: ToolResult) => void;
  onError?: (error: Error) => void;
  onComplete?: (metadata: StreamMetadata) => void;
}

export interface ChatExport {
  version: string;
  exportedAt: number;
  chats: Chat[];
  messages: Record<string, Message[]>;
  settings: Partial<Settings>;
}

export interface ChatImport {
  version: string;
  chats: Chat[];
  messages: Record<string, Message[]>;
  settings?: Partial<Settings>;
}

export interface Suggestion {
  id: string;
  title: string;
  prompt: string;
  category: 'coding' | 'reasoning' | 'creative' | 'analysis' | 'learning' | 'general';
  icon?: string;
}

export interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  action: string;
  description: string;
}

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export interface ModalState {
  isOpen: boolean;
  data?: unknown;
}

export interface ConfirmDialogState extends ModalState {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel?: () => void;
  variant?: 'danger' | 'primary' | 'secondary';
}

export interface SearchResult {
  query: string;
  results: Array<{
    title: string;
    url: string;
    snippet: string;
    score?: number;
    publishedDate?: string;
  }>;
  answer?: string;
  followUpQuestions?: string[];
}

export interface WebSearchConfig {
  engine: 'news' | 'general' | 'academic';
  maxResults: number;
  includeDomains?: string[];
  excludeDomains?: string[];
  recencyDays?: number;
}

export interface ReasoningStep {
  step: number;
  type: 'thought' | 'calculation' | 'verification' | 'conclusion';
  content: string;
  latex?: string;
  confidence?: number;
}

export interface CodeExecutionResult {
  success: boolean;
  output?: string;
  error?: string;
  executionTime: number;
  language: string;
}

export interface FileAttachment {
  id: string;
  name: string;
  type: string;
  size: number;
  data: string;
  preview?: string;
}

export interface UserPreferences {
  name: string;
  avatar?: string;
  bio?: string;
  timezone: string;
  dateFormat: string;
  timeFormat: '12h' | '24h';
}

export interface AnalyticsEvent {
  event: string;
  properties: Record<string, unknown>;
  timestamp: number;
  sessionId: string;
  userId?: string;
}

export interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: React.ErrorInfo;
}

export interface LoadingState {
  isLoading: boolean;
  message?: string;
  progress?: number;
}

export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;

export type NonEmptyArray<T> = [T, ...T[]];

export type ValueOf<T> = T[keyof T];

export type KeysOfType<T, U> = {
  [K in keyof T]: T[K] extends U ? K : never;
}[keyof T];

export interface WindowWithAbhynex extends Window {
  __ABHYNEX__?: {
    version: string;
    buildTime: string;
    environment: 'development' | 'production' | 'preview';
  };
}

declare global {
  interface Window extends WindowWithAbhynex {}
}
