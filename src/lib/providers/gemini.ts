import { GoogleGenerativeAI, GenerativeModel, Content, Part } from '@google/generative-ai';
import type { Message, StreamChunk, ProviderId, Mode } from '@/lib/types';
import type { StreamChatConfig, KeyTestResult, StreamCallbacks } from './base';

const GEMINI_PROVIDER_ID: ProviderId = 'gemini';

const GEMINI_MODELS = [
  'gemini-1.5-pro',
  'gemini-1.5-flash',
  'gemini-1.5-flash-8b',
  'gemini-1.0-pro',
  'gemini-1.0-pro-vision',
] as const;

type GeminiModelId = (typeof GEMINI_MODELS)[number];

function mapRole(role: Message['role']): 'user' | 'model' {
  if (role === 'assistant') return 'model';
  return 'user';
}

function messageToContent(message: Message): Content {
  const parts: Part[] = [];

  if (typeof message.content === 'string') {
    parts.push({ text: message.content });
  } else if (Array.isArray(message.content)) {
    for (const block of message.content) {
      if (block.type === 'text') {
        parts.push({ text: block.text });
      } else if (block.type === 'image_url' && block.image_url?.url) {
        const url = block.image_url.url;
        if (url.startsWith('data:')) {
          const [header, base64] = url.split(',');
          const mimeType = header.match(/data:(.*?);base64/)?.[1] ?? 'image/png';
          parts.push({ inlineData: { mimeType, data: base64 } });
        } else {
          parts.push({ text: `[Image: ${url}]` });
        }
      } else if (block.type === 'tool_call') {
        parts.push({
          functionCall: {
            name: block.tool_call.name,
            args: JSON.parse(block.tool_call.arguments),
          },
        });
      } else if (block.type === 'tool_result') {
        parts.push({
          functionResponse: {
            name: block.tool_result.name,
            response: { result: block.tool_result.content },
          },
        });
      }
    }
  }

  return { role: mapRole(message.role), parts };
}

function buildSystemPrompt(mode: Mode, customPrompt?: string): string | undefined {
  if (customPrompt) return customPrompt;

  const prompts: Record<Mode, string> = {
    default: `You are ABHYNEX AI, a helpful, harmless, and honest AI assistant. Provide clear, accurate, and well-structured responses. Use markdown formatting when appropriate.`,
    coding: `You are ABHYNEX AI in Coding Mode. You are an expert software engineer and architect with 20+ years of experience. Write production-ready, clean, well-documented code. Follow best practices: type safety, error handling, security, performance, and accessibility. Explain your reasoning. Use proper file structure and modern patterns.`,
    reasoning: `You are ABHYNEX AI in Reasoning Mode. Think step-by-step through complex problems. Show your work clearly. For mathematics, use KaTeX formatting: inline math with $...$ and display math with $$...$$. Break down problems into logical steps. Verify your conclusions.`,
  };

  return prompts[mode];
}

function convertTools(tools?: StreamChatConfig['tools']) {
  if (!tools?.length) return undefined;

  return tools.map((tool) => ({
    functionDeclarations: [
      {
        name: tool.function.name,
        description: tool.function.description,
        parameters: tool.function.parameters as Record<string, unknown>,
      },
    ],
  }));
}

async function streamWithCallbacks(
  model: GenerativeModel,
  contents: Content[],
  config: StreamChatConfig,
  callbacks: StreamCallbacks
): Promise<void> {
  const systemPrompt = buildSystemPrompt(config.mode, config.systemPrompt);
  const tools = convertTools(config.tools);

  const generationConfig = {
    temperature: config.temperature ?? 0.7,
    maxOutputTokens: config.maxTokens ?? 8192,
    candidateCount: 1,
  };

  const requestOptions: Record<string, unknown> = {
    generationConfig,
  };

  if (systemPrompt) {
    requestOptions.systemInstruction = { parts: [{ text: systemPrompt }] };
  }

  if (tools) {
    requestOptions.tools = tools;
    if (config.toolChoice) {
      requestOptions.toolConfig = {
        functionCallingConfig: {
          mode:
            config.toolChoice === 'none'
              ? 'NONE'
              : config.toolChoice === 'auto'
                ? 'AUTO'
                : 'ANY',
          allowedFunctionNames:
            config.toolChoice !== 'auto' && config.toolChoice !== 'none'
              ? [config.toolChoice.function.name]
              : undefined,
        },
      };
    }
  }

  const stream = await model.generateContentStream({
    contents,
    ...requestOptions,
  });

  for await (const chunk of stream.stream) {
    if (config.signal?.aborted) {
      break;
    }

    const candidate = chunk.candidates?.[0];
    if (!candidate) continue;

    const content = candidate.content;
    if (!content?.parts?.length) continue;

    for (const part of content.parts) {
      if (part.text) {
        callbacks.onContent(part.text);
      }

      if (part.functionCall) {
        const callId = `call_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
        callbacks.onToolCall?.({
          id: callId,
          name: part.functionCall.name,
          arguments: JSON.stringify(part.functionCall.args),
        });
      }

      if (part.functionResponse) {
        callbacks.onToolCall?.({
          id: `result_${Date.now()}`,
          name: part.functionResponse.name,
          arguments: JSON.stringify(part.functionResponse.response),
        });
      }
    }

    if (candidate.finishReason && candidate.finishReason !== 'STOP') {
      break;
    }
  }
}

export const geminiProvider = {
  id: GEMINI_PROVIDER_ID,
  name: 'Google Gemini',
  models: [...GEMINI_MODELS],

  async streamChat(config: StreamChatConfig, callbacks: StreamCallbacks): Promise<void> {
    const apiKey = config.apiKey;

    if (!apiKey) {
      throw new Error('No API key provided for Gemini');
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: config.modelId });

    const contents: Content[] = config.messages.map(messageToContent);

    await streamWithCallbacks(model, contents, config, callbacks);
  },

  async testKey(apiKey: string): Promise<KeyTestResult> {
    const startTime = Date.now();
    const testModel: GeminiModelId = 'gemini-1.5-flash';

    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: testModel });

      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: 'Hello, respond with "OK" only.' }] }],
        generationConfig: { maxOutputTokens: 10, temperature: 0 },
      });

      const text = result.response?.text()?.trim();
      const latency = Date.now() - startTime;

      if (!text) {
        return {
          valid: false,
          error: 'Empty response from Gemini API',
          modelTested: testModel,
          latency,
        };
      }

      return {
        valid: true,
        modelTested: testModel,
        latency,
      };
    } catch (error) {
      const latency = Date.now() - startTime;
      const message = error instanceof Error ? error.message : 'Unknown error';

      if (message.includes('API_KEY_INVALID') || message.includes('API key not valid')) {
        return { valid: false, error: 'Invalid API key', modelTested: testModel, latency };
      }
      if (message.includes('PERMISSION_DENIED')) {
        return { valid: false, error: 'Permission denied - check API key permissions', modelTested: testModel, latency };
      }
      if (message.includes('QUOTA_EXCEEDED') || message.includes('quota')) {
        return { valid: false, error: 'Quota exceeded', modelTested: testModel, latency };
      }

      return { valid: false, error: message, modelTested: testModel, latency };
    }
  },
} as const;
