import { NextRequest, NextResponse } from 'next/server';
import { getSharedTimelineByToken, getTimeline } from '@/services/timelineService';
import { getErrorMessage } from '@/lib/error';
import { getRequestAuth } from '@/lib/supabaseServer';
import { getUserRoleById } from '@/services/authService';
import { assertTimelineAccess } from '@/services/eventService';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Profile id is required' }, { status: 400 });
    }

    const authContext = await getRequestAuth(req);
    if (authContext.client && authContext.user) {
      const role = await getUserRoleById(authContext.client, authContext.user.id);
      await assertTimelineAccess(authContext.user.id, role, id, authContext.client);
      const timeline = await getTimeline(id, authContext.client);
      return NextResponse.json(timeline);
    }

    const sharedTimeline = await getSharedTimelineByToken(id);
    if (sharedTimeline.length === 0) {
      return NextResponse.json({ error: 'Timeline not found' }, { status: 404 });
    }
    return NextResponse.json(sharedTimeline);
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    if (error instanceof Error && error.message.toLowerCase().includes('access denied')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('GET /api/timeline/[id] failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
