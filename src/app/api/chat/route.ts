import { NextRequest, NextResponse } from 'next/server';
import { getProvider, getAllProviders } from '@/lib/providers';
import type { Message, StreamChunk, ProviderId } from '@/lib/types';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

interface ChatRequestBody {
  messages: Message[];
  providerId: ProviderId;
  modelId: string;
  mode: 'default' | 'coding' | 'reasoning';
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  tools?: Array<{
    type: 'function';
    function: {
      name: string;
      description: string;
      parameters: Record<string, unknown>;
    };
  }>;
  toolChoice?: 'auto' | 'none';
}

async function resolveApiKey(providerId: ProviderId, request: NextRequest): Promise<string> {
  const authHeader = request.headers.get('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    if (token) return token;
  }
  const headerKey = request.headers.get('X-Api-Key');
  if (headerKey) return headerKey;

  const envKeyName = `${providerId.toUpperCase()}_API_KEY`;
  const envKey = process.env[envKeyName];
  if (envKey) return envKey;

  return '';
}

function createStreamResponse(stream: AsyncIterable<StreamChunk>): NextResponse {
  const encoder = new TextEncoder();

  const readableStream = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          const dataString = JSON.stringify(chunk);
          controller.enqueue(encoder.encode(`data: ${dataString}\n\n`));
        }
        controller.enqueue(encoder.encode('data: {"type":"done"}\n\n'));
        controller.close();
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown streaming error';
        const errorChunk: StreamChunk = {
          type: 'error',
          content: errorMessage,
        };
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(errorChunk)}\n\n`));
        controller.close();
      }
    },
  });

  return new NextResponse(readableStream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
    },
  });
}

function buildSystemPrompt(mode: 'default' | 'coding' | 'reasoning', customPrompt?: string): string {
  if (customPrompt) return customPrompt;

  switch (mode) {
    case 'coding':
      return 'You are ABHYNEX Ai Code, an elite senior software engineer and architect with 20+ years of experience. Provide clean, robust, secure, and fully implemented code with proper error handling and types. Never use placeholders or TODOs.';
    case 'reasoning':
      return 'You are ABHYNEX Ai Reasoning, an advanced analytical intellect specialized in deep logic, problem-solving, math, and step-by-step verification.';
    case 'default':
    default:
      return 'You are ABHYNEX Ai, a warm, erudite, and polished reading and reasoning assistant with an editorial paper aesthetic. Be concise, accurate, and insightful.';
  }
}

function convertMessagesForProvider(messages: Message[]): any[] {
    return messages.map((msg) => ({
     id: msg.id,
     role: msg.role,
     content: msg.content,
     timestamp: msg.timestamp,
     metadata: msg.metadata,
     toolCalls: msg.toolCalls ?? [],
     toolResults: msg.toolResults ?? null,
    }));
  }

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = (await request.json()) as ChatRequestBody;
    const { messages, providerId, modelId, mode = 'default', systemPrompt, temperature, maxTokens, tools, toolChoice } = body;

    if (!providerId) {
      return NextResponse.json({ error: 'Missing providerId in request body' }, { status: 400 });
    }

    const provider = getProvider(providerId);
    if (!provider) {
      return NextResponse.json({ error: `Provider not found: ${providerId}` }, { status: 400 });
    }

    const apiKey = await resolveApiKey(providerId, request);
    if (!apiKey) {
      return NextResponse.json(
        { error: `API key is required for provider: ${providerId}. Please configure it in Settings or environment variables.` },
        { status: 401 }
      );
    }

    const sanitizedMessages = convertMessagesForProvider(messages || []);
    const resolvedSystemPrompt = buildSystemPrompt(mode, systemPrompt);

    const stream = provider.streamChat({
      messages: sanitizedMessages,
      modelId: modelId || provider.models[0]?.id,
      mode,
      systemPrompt: resolvedSystemPrompt,
      temperature,
      maxTokens,
      tools,
      toolChoice,
    });

    return createStreamResponse(stream);
  } catch (error) {
    const errMessage = error instanceof Error ? error.message : 'Internal server error';
    console.error('Chat API error:', error);
    return NextResponse.json({ error: errMessage }, { status: 500 });
  }
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    name: 'ABHYNEX Ai Chat API',
    version: '1.0.0',
    status: 'online',
    providers: getAllProviders().map((p) => ({ id: p.id, name: p.name, models: p.models.map((m) => m.id) })),
  });
}
