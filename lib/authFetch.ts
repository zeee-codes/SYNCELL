import { supabase } from '@/lib/supabaseClient';
import { SafeFetchResult, safeFetchJson } from '@/lib/safeFetch';

export async function getAccessToken(): Promise<string> {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) throw error;
  if (!session?.access_token) {
    throw new Error('Authentication session is missing. Please sign in again.');
  }

  return session.access_token;
}

export async function getAccessTokenSafe(): Promise<SafeFetchResult<{ accessToken: string }>> {
  try {
    const accessToken = await getAccessToken();
    return { ok: true, data: { accessToken }, error: null };
  } catch {
    return {
      ok: false,
      data: null,
      error: {
        message: 'Your session has expired. Please sign in again.',
        retryable: false,
        status: 401,
      },
      status: 401,
    };
  }
}

export async function safeAuthFetchJson<T>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<SafeFetchResult<T>> {
  const tokenResult = await getAccessTokenSafe();
  if (!tokenResult.ok || !tokenResult.data) {
    return {
      ok: false,
      data: null,
      error: tokenResult.error,
      status: tokenResult.status,
    };
  }

  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${tokenResult.data.accessToken}`);

  return safeFetchJson<T>(input, {
    ...init,
    headers,
  });
}
