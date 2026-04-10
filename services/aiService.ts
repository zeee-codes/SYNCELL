import { getErrorMessage } from '@/lib/error';
import type { UserRole } from '@/types/domain';

interface GenerateSummaryInput {
  role: UserRole;
  prompt: string;
  context?: Record<string, unknown>;
}

interface GeminiApiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
}

function normalizeModelName(value: string): string {
  return value.replace(/^models\//i, '').trim();
}

const GEMINI_MODELS = Array.from(
  new Set(
    [
      process.env.GEMINI_MODEL,
      'gemini-2.5-flash',
      'gemini-1.5-flash',
      'gemini-1.5-pro',
    ]
      .filter((model): model is string => Boolean(model))
      .map(normalizeModelName)
      .filter(Boolean)
  )
);
const REQUEST_TIMEOUT_MS = 8000;
const MAX_RETRIES = 2;

function getSystemInstruction(role: UserRole): string {
  if (role === 'doctor') {
    return 'Provide a concise clinical summary with medical terminology and key red flags.';
  }
  if (role === 'lab') {
    return 'Provide a structured lab-focused interpretation with concise action points.';
  }
  return 'Explain findings in simple patient-friendly language with practical next steps.';
}

function buildPrompt(input: GenerateSummaryInput): string {
  const contextJson = JSON.stringify(input.context || {}, null, 2);
  return [
    getSystemInstruction(input.role),
    '',
    'User request:',
    input.prompt,
    '',
    'Structured context:',
    contextJson,
  ].join('\n');
}

async function callGeminiApi(body: unknown): Promise<GeminiApiResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is missing in environment configuration.');
  }

  let lastError: unknown = null;

  for (const model of GEMINI_MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

      try {
        const response = await fetch(`${endpoint}?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        clearTimeout(timeout);

        if (!response.ok) {
          const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
          const message = payload.error?.message || `Gemini API failed (${response.status})`;
          const normalizedMessage = message.toLowerCase();
          const isModelUnavailable =
            normalizedMessage.includes('no longer available') ||
            normalizedMessage.includes('not found') ||
            normalizedMessage.includes('unsupported model') ||
            normalizedMessage.includes('is not found for api version');

          if ((response.status === 404 || response.status === 400 || isModelUnavailable) && attempt === 0) {
            lastError = new Error(message);
            break;
          }

          if (attempt < MAX_RETRIES && response.status >= 500) continue;
          throw new Error(message);
        }

        return (await response.json()) as GeminiApiResponse;
      } catch (error: unknown) {
        clearTimeout(timeout);
        lastError = error;
        if (attempt < MAX_RETRIES) continue;
        break;
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Gemini request failed unexpectedly.');
}

export async function generateAiSummary(input: GenerateSummaryInput) {
  try {
    const payload = {
      contents: [
        {
          parts: [{ text: buildPrompt(input) }],
        },
      ],
    };

    const response = await callGeminiApi(payload);
    const text = response.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!text) {
      return {
        ok: false as const,
        summary: null,
        error: 'AI response was empty. Please try again.',
      };
    }

    return {
      ok: true as const,
      summary: text,
      error: null,
    };
  } catch (error: unknown) {
    console.error('AI summary generation failed', error);
    return {
      ok: false as const,
      summary: null,
      error: `AI request failed: ${getErrorMessage(error)}`,
    };
  }
}
