import { NextRequest, NextResponse } from 'next/server';
import { generateAiSummary } from '@/services/aiService';
import type { UserRole } from '@/types/domain';

function normalizeRole(value: unknown): UserRole {
  if (value === 'doctor' || value === 'lab') return value;
  return 'user';
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as
    | { role?: unknown; prompt?: unknown; context?: unknown }
    | null;

  if (!body || typeof body.prompt !== 'string' || body.prompt.trim().length < 3) {
    return NextResponse.json({ error: 'Prompt must be at least 3 characters.' }, { status: 400 });
  }

  const result = await generateAiSummary({
    role: normalizeRole(body.role),
    prompt: body.prompt.trim(),
    context: typeof body.context === 'object' && body.context ? (body.context as Record<string, unknown>) : {},
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error || 'AI request failed' }, { status: 502 });
  }

  return NextResponse.json({ summary: result.summary });
}
