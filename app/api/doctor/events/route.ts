import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/apiAuth';
import { getErrorMessage } from '@/lib/error';
import { createMedicalEvent } from '@/services/eventService';

export async function POST(req: NextRequest) {
  try {
    const context = await requireApiRole(req, ['doctor']);
    if (context instanceof NextResponse) return context;

    const body = (await req.json().catch(() => null)) as
      | {
          patientProfileId?: unknown;
          title?: unknown;
          description?: unknown;
          eventType?: unknown;
          eventDate?: unknown;
          fileUrl?: unknown;
        }
      | null;

    if (
      !body ||
      typeof body.patientProfileId !== 'string' ||
      typeof body.title !== 'string' ||
      typeof body.eventType !== 'string' ||
      !body.patientProfileId ||
      !body.title.trim() ||
      !body.eventType.trim()
    ) {
      return NextResponse.json({ error: 'patientProfileId, title, and eventType are required' }, { status: 400 });
    }

    const eventDate =
      typeof body.eventDate === 'string' && body.eventDate.trim()
        ? body.eventDate.trim()
        : new Date().toISOString();

    const description = typeof body.description === 'string' ? body.description.trim() : null;
    const fileUrl = typeof body.fileUrl === 'string' && body.fileUrl.trim() ? body.fileUrl.trim() : null;

    const created = await createMedicalEvent(
      {
        patientProfileId: body.patientProfileId,
        actorId: context.user.id,
        actorRole: 'doctor',
        title: body.title.trim(),
        description,
        eventType: body.eventType.trim(),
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
    console.error('POST /api/doctor/events failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
