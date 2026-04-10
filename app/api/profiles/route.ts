import { NextRequest, NextResponse } from 'next/server';
import { createProfile, getProfiles } from '@/services/profileService';
import { getErrorMessage } from '@/lib/error';
import { getRequestAuth } from '@/lib/supabaseServer';

export async function GET(req: NextRequest) {
  try {
    const { client, user } = await getRequestAuth(req);
    if (!client || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const profiles = await getProfiles(user.id, client);
    return NextResponse.json(profiles);
  } catch (error: unknown) {
    console.error('GET /api/profiles failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { client, user } = await getRequestAuth(req);
    if (!client || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, relation } = await req.json();
    
    if (!name || !relation) {
      return NextResponse.json(
        { error: 'Name and relation are required' },
        { status: 400 }
      );
    }

    const profile = await createProfile(user.id, name, relation, client);
    return NextResponse.json(profile, { status: 201 });
  } catch (error: unknown) {
    console.error('POST /api/profiles failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
