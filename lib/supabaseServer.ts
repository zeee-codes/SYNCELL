import { NextRequest } from 'next/server';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

function getRequiredEnv(name: 'NEXT_PUBLIC_SUPABASE_URL' | 'NEXT_PUBLIC_SUPABASE_ANON_KEY'): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}. Add it to .env.local and restart the app.`);
  }
  return value;
}

function getBearerToken(req: NextRequest): string | null {
  const authHeader = req.headers.get('authorization');
  if (!authHeader) return null;
  const [scheme, token] = authHeader.split(' ');
  if (!scheme || !token || scheme.toLowerCase() !== 'bearer') return null;
  return token.trim();
}

export function createServerSupabaseClient(accessToken: string): SupabaseClient {
  return createClient(
    getRequiredEnv('NEXT_PUBLIC_SUPABASE_URL'),
    getRequiredEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    }
  );
}

interface RequestAuthResult {
  client: SupabaseClient | null;
  user: User | null;
  error: string | null;
}

export async function getRequestAuth(req: NextRequest): Promise<RequestAuthResult> {
  const accessToken = getBearerToken(req);
  if (!accessToken) {
    return { client: null, user: null, error: 'Missing bearer token' };
  }

  const client = createServerSupabaseClient(accessToken);
  const {
    data: { user },
    error,
  } = await client.auth.getUser(accessToken);

  if (error || !user) {
    return { client: null, user: null, error: error?.message || 'Invalid session' };
  }

  return { client, user, error: null };
}
