import { NextRequest, NextResponse } from 'next/server';
import { getErrorMessage } from '@/lib/error';
import { getRequestAuth } from '@/lib/supabaseServer';
import { upsertUserRole } from '@/services/authService';
import { ensureDoctorProfile } from '@/services/connectionService';
import type { UserRole } from '@/types/domain';

function normalizeRole(value: unknown): UserRole | null {
  if (value === 'patient') return 'user';
  if (value === 'doctor' || value === 'lab' || value === 'user') return value;
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const { client, user } = await getRequestAuth(req);
    if (!client || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as { role?: unknown };
    const metadataRole = normalizeRole(user.user_metadata?.role);
    const requestedRole = normalizeRole(body.role);
    const finalRole = metadataRole ?? requestedRole ?? 'user';

    await upsertUserRole(
      client,
      {
        id: user.id,
        email: user.email || '',
      },
      finalRole
    );

    if (finalRole === 'doctor') {
      await ensureDoctorProfile(user.id, user.email, client);
    }

    return NextResponse.json({ ok: true, role: finalRole });
  } catch (error: unknown) {
    console.error('POST /api/auth/bootstrap failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
