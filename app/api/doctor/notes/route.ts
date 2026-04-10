import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/apiAuth';
import { getErrorMessage } from '@/lib/error';
import { createMedicalEvent, assertTimelineAccess } from '@/services/eventService';
import { getPatientTimelineEvents } from '@/services/timelineService';

export async function GET(req: NextRequest) {
  try {
    const context = await requireApiRole(req, ['doctor', 'user']);
    if (context instanceof NextResponse) return context;

    const { searchParams } = new URL(req.url);
    const patientProfileId = searchParams.get('patientProfileId');
    const page = Number(searchParams.get('page') || '1');
    const pageSize = Number(searchParams.get('pageSize') || '20');

    if (!patientProfileId) {
      return NextResponse.json({ error: 'patientProfileId is required' }, { status: 400 });
    }

    await assertTimelineAccess(context.user.id, context.role, patientProfileId, context.client);
    const events = await getPatientTimelineEvents(patientProfileId, { page, pageSize }, context.client);
    return NextResponse.json(events);
  } catch (error: unknown) {
    if (error instanceof Error && (error.message === 'Forbidden' || error.message.toLowerCase().includes('access denied'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('GET /api/doctor/notes failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const context = await requireApiRole(req, ['doctor']);
    if (context instanceof NextResponse) return context;

    const body = (await req.json().catch(() => null)) as
      | {
          patientProfileId?: unknown;
          title?: unknown;
          note?: unknown;
          description?: unknown;
          eventType?: unknown;
          eventDate?: unknown;
          fileUrl?: unknown;
        }
      | null;

    if (!body || typeof body.patientProfileId !== 'string' || !body.patientProfileId) {
      return NextResponse.json({ error: 'patientProfileId is required' }, { status: 400 });
    }

    const fallbackDescription = typeof body.note === 'string' ? body.note.trim() : '';
    const title =
      typeof body.title === 'string' && body.title.trim()
        ? body.title.trim()
        : fallbackDescription
          ? 'Doctor note'
          : '';

    if (!title) {
      return NextResponse.json({ error: 'title or note is required' }, { status: 400 });
    }

    const description =
      typeof body.description === 'string'
        ? body.description.trim()
        : fallbackDescription || null;

    const eventType =
      typeof body.eventType === 'string' && body.eventType.trim()
        ? body.eventType.trim()
        : 'doctor_note';

    const eventDate =
      typeof body.eventDate === 'string' && body.eventDate.trim()
        ? body.eventDate.trim()
        : new Date().toISOString();

    const fileUrl = typeof body.fileUrl === 'string' && body.fileUrl.trim() ? body.fileUrl.trim() : null;

    const created = await createMedicalEvent(
      {
        patientProfileId: body.patientProfileId,
        actorId: context.user.id,
        actorRole: 'doctor',
        title,
        description,
        eventType,
        eventDate,
        fileUrl,
      },
      context.client
    );

    return NextResponse.json(created, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && error.message.toLowerCase().includes('not connected')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('POST /api/doctor/notes failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
