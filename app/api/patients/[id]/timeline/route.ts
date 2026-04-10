import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/apiAuth';
import { getErrorMessage } from '@/lib/error';
import { getPatientTimelineEvents } from '@/services/timelineService';
import { assertTimelineAccess } from '@/services/eventService';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const context = await requireApiRole(req, ['user', 'doctor']);
    if (context instanceof NextResponse) return context;

    const { id: patientProfileId } = await params;
    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get('page') || '1');
    const pageSize = Number(searchParams.get('pageSize') || '20');

    await assertTimelineAccess(context.user.id, context.role, patientProfileId, context.client);

    const events = await getPatientTimelineEvents(patientProfileId, { page, pageSize }, context.client);
    return NextResponse.json(events);
  } catch (error: unknown) {
    if (error instanceof Error && (error.message === 'Forbidden' || error.message.toLowerCase().includes('access denied'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('GET /api/patients/[id]/timeline failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
