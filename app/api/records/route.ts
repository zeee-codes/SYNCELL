import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/apiAuth';
import { getErrorMessage } from '@/lib/error';
import {
  assertTimelineAccess,
  createMedicalEvent,
  listMedicalRecordsByPatientProfile,
} from '@/services/eventService';

export async function GET(req: NextRequest) {
  try {
    const context = await requireApiRole(req, ['user', 'doctor']);
    if (context instanceof NextResponse) return context;

    const { searchParams } = new URL(req.url);
    const profileId = searchParams.get('profile_id');
    if (!profileId) {
      return NextResponse.json({ error: 'profile_id is required' }, { status: 400 });
    }

    await assertTimelineAccess(context.user.id, context.role, profileId, context.client);
    const records = await listMedicalRecordsByPatientProfile(profileId, context.client);
    return NextResponse.json(records);
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('GET /api/records failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const context = await requireApiRole(req, ['user']);
    if (context instanceof NextResponse) return context;

    const body = (await req.json().catch(() => ({}))) as {
      profile_id?: unknown;
      title?: unknown;
      type?: unknown;
      date?: unknown;
      file_url?: unknown;
      notes?: unknown;
    };

    const profileId = typeof body.profile_id === 'string' ? body.profile_id : '';
    const title = typeof body.title === 'string' ? body.title : '';
    const eventType = typeof body.type === 'string' ? body.type : '';
    const eventDate = typeof body.date === 'string' ? body.date : '';
    const fileUrl = typeof body.file_url === 'string' && body.file_url.trim() ? body.file_url.trim() : null;
    const notes = typeof body.notes === 'string' ? body.notes : null;

    if (!profileId || !title.trim() || !eventType.trim() || !eventDate) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const created = await createMedicalEvent(
      {
        patientProfileId: profileId,
        actorId: context.user.id,
        actorRole: 'user',
        title: title.trim(),
        description: notes,
        eventType: eventType.trim(),
        eventDate,
        fileUrl,
      },
      context.client
    );

    return NextResponse.json(created, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && error.message.toLowerCase().includes('access denied')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('POST /api/records failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
