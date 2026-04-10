import { NextRequest, NextResponse } from 'next/server';
import { getTimeline } from '@/services/timelineService';
import { getErrorMessage } from '@/lib/error';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Profile id is required' }, { status: 400 });
    }
    const timeline = await getTimeline(id);
    return NextResponse.json(timeline);
  } catch (error: unknown) {
    console.error('GET /api/timeline/[id] failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
