import { NextRequest, NextResponse } from 'next/server';
import { validateProviderKey, getProvider } from '@/lib/providers';
import { APIKeyStatus } from '@/lib/types';

export const runtime = 'edge';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const { providerId, apiKey } = body as { providerId?: string; apiKey?: string };

    if (!providerId || !apiKey) {
      return NextResponse.json(
        { error: 'Missing required fields: providerId and apiKey' },
        { status: 400 }
      );
    }

    const provider = getProvider(providerId);
    if (!provider) {
      return NextResponse.json(
        { error: `Unknown provider: ${providerId}` },
        { status: 400 }
      );
    }

    if (typeof provider.testKey !== 'function') {
      return NextResponse.json(
        { error: `Provider ${providerId} does not support key validation` },
        { status: 501 }
      );
    }

    const startTime = Date.now();
    let isValid = false;
    let errorMessage: string | undefined;
    let modelTested: string | undefined;

    try {
      const result = await provider.testKey(apiKey);
      isValid = result.valid;
      errorMessage = result.error;
      modelTested = result.modelTested;
    } catch (err) {
      isValid = false;
      errorMessage = err instanceof Error ? err.message : 'Unknown validation error';
    }

    const latency = Date.now() - startTime;

    const status: APIKeyStatus = {
      providerId,
      valid: isValid,
      lastTested: Date.now(),
      latency,
      error: errorMessage,
      modelTested,
    };

    return NextResponse.json({ status });
  } catch (err) {
    console.error('[test-key] Validation error:', err);
    return NextResponse.json(
      { error: 'Internal server error during key validation' },
      { status: 500 }
    );
  }
}
