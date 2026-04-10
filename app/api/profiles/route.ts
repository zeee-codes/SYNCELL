import { NextRequest, NextResponse } from 'next/server';
import { createProfile, getProfiles } from '@/services/profileService';
import { getErrorMessage } from '@/lib/error';
import { requireApiRole } from '@/lib/apiAuth';

export async function GET(req: NextRequest) {
  try {
    const context = await requireApiRole(req, ['user']);
    if (context instanceof NextResponse) return context;

    const profiles = await getProfiles(context.user.id, context.client);
    return NextResponse.json(profiles);
  } catch (error: unknown) {
    console.error('GET /api/profiles failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const context = await requireApiRole(req, ['user']);
    if (context instanceof NextResponse) return context;

    const { name, relation, dob } = (await req.json().catch(() => ({}))) as {
      name?: unknown;
      relation?: unknown;
      dob?: unknown;
    };
    
    if (typeof name !== 'string' || !name.trim()) {
      return NextResponse.json(
        { error: 'Name is required' },
        { status: 400 }
      );
    }

    const parsedDob = typeof dob === 'string' && dob.trim() ? dob.trim() : null;
    const parsedRelation = typeof relation === 'string' && relation.trim() ? relation.trim() : 'self';

    const profile = await createProfile(context.user.id, name.trim(), parsedRelation, parsedDob, context.client);
    return NextResponse.json(profile, { status: 201 });
  } catch (error: unknown) {
    console.error('POST /api/profiles failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
