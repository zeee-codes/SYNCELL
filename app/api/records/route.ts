import { NextRequest, NextResponse } from 'next/server';
import { createRecord, getRecordsByProfile } from '@/services/recordService';
import { getCurrentUser } from '@/services/authService';
import { getProfileById } from '@/services/profileService';
import { getErrorMessage } from '@/lib/error';

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const profileId = searchParams.get('profile_id');

    if (!profileId) {
      return NextResponse.json(
        { error: 'profile_id is required' },
        { status: 400 }
      );
    }

    // Verify user owns this profile
    const profile = await getProfileById(profileId);
    if (!profile || profile.user_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const records = await getRecordsByProfile(profileId);
    return NextResponse.json(records);
  } catch (error: unknown) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { profile_id, title, type, date, file_url, notes } = body;

    if (!profile_id || !title || !type || !date) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Verify user owns this profile
    const profile = await getProfileById(profile_id);
    if (!profile || profile.user_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const record = await createRecord({
      profile_id,
      title,
      type,
      date,
      file_url,
      notes,
    });

    return NextResponse.json(record, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
