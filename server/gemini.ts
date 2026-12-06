import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY;

export function getGeminiClient(): GoogleGenAI {
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server. Set it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export const ai = new GoogleGenAI({
  apiKey: apiKey || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export const ttsAi = new GoogleGenAI({
  apiKey: apiKey || '',
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export const liveAi = new GoogleGenAI({
  apiKey: apiKey || '',
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export function isRetryableGeminiError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('503') ||
    msg.includes('500') ||
    msg.includes('unavailable') ||
    msg.includes('timeout') ||
    msg.includes('econnreset') ||
    msg.includes('fetch failed')
  );
}

export function formatGeminiError(error: unknown): { message: string; code: string; retryable: boolean } {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();

  if (!process.env.GEMINI_API_KEY) {
    return {
      message: 'Gemini API key is missing. Please configure GEMINI_API_KEY in Settings > Secrets.',
      code: 'API_KEY_MISSING',
      retryable: false,
    };
  }
  if (lower.includes('permission_denied') || lower.includes('api_key_invalid') || lower.includes('403') || lower.includes('400')) {
    if (lower.includes('api key') || lower.includes('permission')) {
      return {
        message: 'API access was denied. Please verify your GEMINI_API_KEY in Settings > Secrets.',
        code: 'API_KEY_INVALID',
        retryable: false,
      };
    }
  }
  if (lower.includes('resource_exhausted') || lower.includes('429')) {
    return {
      message: 'Rate limit or quota reached for this model. Please wait a moment and try again.',
      code: 'RESOURCE_EXHAUSTED',
      retryable: true,
    };
  }
  if (lower.includes('aborted') || lower.includes('timeout')) {
    return {
      message: 'The AI request timed out. Please try again or switch to Fast mode.',
      code: 'TIMEOUT',
      retryable: true,
    };
  }
  return {
    message: raw || 'An unexpected AI service error occurred.',
    code: 'INTERNAL_ERROR',
    retryable: isRetryableGeminiError(error),
  };
}

export async function withRetry<T>(
  operation: () => Promise<T>,
  options: { maxAttempts?: number; baseDelayMs?: number; signal?: AbortSignal } = {}
): Promise<T> {
  const maxAttempts = options.maxAttempts ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 600;

  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (options.signal?.aborted) {
      throw new Error('Request aborted');
    }
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt === maxAttempts || !isRetryableGeminiError(error)) {
        throw error;
      }
      const jitter = Math.floor(Math.random() * 200);
      const delay = baseDelayMs * Math.pow(2, attempt - 1) + jitter;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}
