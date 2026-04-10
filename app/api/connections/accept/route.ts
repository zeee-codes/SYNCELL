import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/apiAuth';
import { getErrorMessage } from '@/lib/error';
import { acceptConnectionCode } from '@/services/connectionService';

export async function POST(req: NextRequest) {
  try {
    const context = await requireApiRole(req, ['doctor']);
    if (context instanceof NextResponse) return context;

    const body = (await req.json().catch(() => null)) as { connectionCode?: unknown } | null;
    if (!body || typeof body.connectionCode !== 'string' || !body.connectionCode.trim()) {
      return NextResponse.json({ error: 'connectionCode is required' }, { status: 400 });
    }

    const accepted = await acceptConnectionCode(
      {
        doctorUserId: context.user.id,
        connectionCode: body.connectionCode,
        doctorEmail: context.user.email,
      },
      context.client
    );

    return NextResponse.json(accepted, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && error.message.toLowerCase().includes('not found')) {
      return NextResponse.json({ error: 'Connection code not found' }, { status: 404 });
    }
    if (error instanceof Error && error.message.toLowerCase().includes('already used')) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error('POST /api/connections/accept failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
