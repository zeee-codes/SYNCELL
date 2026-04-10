import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/apiAuth';
import { getErrorMessage } from '@/lib/error';
import {
  createPendingConnectionCode,
  listPatientProfileConnections,
} from '@/services/connectionService';

export async function GET(req: NextRequest) {
  try {
    const context = await requireApiRole(req, ['user']);
    if (context instanceof NextResponse) return context;

    const { searchParams } = new URL(req.url);
    const patientProfileId = searchParams.get('patientProfileId');
    if (!patientProfileId) {
      return NextResponse.json({ error: 'patientProfileId is required' }, { status: 400 });
    }

    const connections = await listPatientProfileConnections(context.user.id, patientProfileId, context.client);
    return NextResponse.json(connections);
  } catch (error: unknown) {
    if (error instanceof Error && error.message.toLowerCase().includes('access denied')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('GET /api/connections failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const context = await requireApiRole(req, ['user']);
    if (context instanceof NextResponse) return context;

    const body = (await req.json().catch(() => null)) as { patientProfileId?: unknown } | null;
    if (!body || typeof body.patientProfileId !== 'string' || !body.patientProfileId) {
      return NextResponse.json({ error: 'patientProfileId is required' }, { status: 400 });
    }

    const created = await createPendingConnectionCode(
      { ownerUserId: context.user.id, patientProfileId: body.patientProfileId },
      context.client
    );

    return NextResponse.json(created, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && error.message.toLowerCase().includes('access denied')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('POST /api/connections failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
