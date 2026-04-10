import { NextRequest, NextResponse } from 'next/server';
import { createProfile, getProfiles } from '@/services/profileService';
import { getCurrentUser } from '@/services/authService';
import { getErrorMessage } from '@/lib/error';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const profiles = await getProfiles(user.id);
    return NextResponse.json(profiles);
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

    const { name, relation } = await req.json();
    
    if (!name || !relation) {
      return NextResponse.json(
        { error: 'Name and relation are required' },
        { status: 400 }
      );
    }

    const profile = await createProfile(user.id, name, relation);
    return NextResponse.json(profile, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
