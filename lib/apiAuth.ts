import { NextRequest, NextResponse } from 'next/server';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { getRequestAuth } from '@/lib/supabaseServer';
import { getUserRoleById } from '@/services/authService';
import type { UserRole } from '@/types/domain';

export interface ApiAuthContext {
  client: SupabaseClient;
  user: User;
  role: UserRole | null;
}

export async function getApiAuthContext(req: NextRequest): Promise<ApiAuthContext | NextResponse> {
  const { client, user } = await getRequestAuth(req);
  if (!client || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const role = await getUserRoleById(client, user.id);
  return { client, user, role };
}

export async function requireApiRole(
  req: NextRequest,
  allowedRoles: UserRole[]
): Promise<ApiAuthContext | NextResponse> {
  const context = await getApiAuthContext(req);
  if (context instanceof NextResponse) return context;

  if (!context.role || !allowedRoles.includes(context.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  return context;
}
