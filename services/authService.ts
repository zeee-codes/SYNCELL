import { supabase } from '@/lib/supabaseClient';
import type { Session, SupabaseClient, User } from '@supabase/supabase-js';
import type { UserRole } from '@/types/domain';

const ROLE_COOKIE = 'syncell_role';
const AUTH_COOKIE = 'syncell_auth';

interface SignUpParams {
  email: string;
  password: string;
  role: UserRole;
  emailRedirectTo: string;
}

function normalizeRole(value: unknown): UserRole | null {
  if (value === 'patient') return 'user';
  if (value === 'user' || value === 'doctor' || value === 'lab') return value;
  return null;
}

function getRoleFromCookie(): UserRole | null {
  if (typeof document === 'undefined') return null;
  const cookieEntry = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${ROLE_COOKIE}=`));

  if (!cookieEntry) return null;
  const [, value = ''] = cookieEntry.split('=');
  return normalizeRole(decodeURIComponent(value));
}

function mapUsersTableError(error: unknown): Error {
  // Extract message from Supabase PostgrestError or standard Error
  let rawMessage = '';
  if (error instanceof Error) {
    rawMessage = error.message;
  } else if (error && typeof error === 'object') {
    const maybeMsg = (error as Record<string, unknown>).message;
    if (typeof maybeMsg === 'string') rawMessage = maybeMsg;
  }

  // Log full error to console for debugging
  console.error('[authService] users table query error:', error);

  if (rawMessage.toLowerCase().includes('relation') && rawMessage.includes('users')) {
    return new Error('Database setup incomplete: run supabase-migration.sql to create the users role table.');
  }

  if (rawMessage.toLowerCase().includes('permission') || rawMessage.toLowerCase().includes('denied')) {
    return new Error('Permission denied: check RLS policies on users table and verify Supabase project settings.');
  }

  return new Error(`Role lookup failed: ${rawMessage || 'unknown error'}. Please verify your account is set up correctly.`);
}

function isUsersTableMissing(error: unknown): boolean {
  const rawMessage =
    error instanceof Error
      ? error.message
      : error && typeof error === 'object' && typeof (error as Record<string, unknown>).message === 'string'
        ? String((error as Record<string, unknown>).message)
        : '';

  const normalized = rawMessage.toLowerCase();
  return normalized.includes('schema cache') || (normalized.includes('relation') && normalized.includes('users'));
}

export function setAuthCookies(role: UserRole): void {
  if (typeof document === 'undefined') return;
  const normalizedRole = normalizeRole(role) || 'user';
  document.cookie = `${ROLE_COOKIE}=${normalizedRole}; Path=/; Max-Age=${60 * 60 * 24 * 7}; SameSite=Lax`;
  document.cookie = `${AUTH_COOKIE}=1; Path=/; Max-Age=${60 * 60 * 24 * 7}; SameSite=Lax`;
}

export function clearAuthCookies(): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${ROLE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  document.cookie = `${AUTH_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export async function signUpWithRole({ email, password, role, emailRedirectTo }: SignUpParams) {
  const normalizedRole = normalizeRole(role) || 'user';
  const response = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo,
      data: { role: normalizedRole },
    },
  });

  if (response.error) throw response.error;
  return response.data;
}

export async function signInWithRole(email: string, password: string, expectedRole: UserRole) {
  const response = await supabase.auth.signInWithPassword({ email, password });
  if (response.error) throw response.error;

  const normalizedExpectedRole = normalizeRole(expectedRole) || 'user';
  const role = (await getCurrentUserRole()) || normalizedExpectedRole;

  if (role !== normalizedExpectedRole) {
    await supabase.auth.signOut();
    throw new Error(`This account is registered as ${role}. Use the ${role} login page.`);
  }

  setAuthCookies(role);
  return response.data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  clearAuthCookies();
  if (error) throw error;
}

export async function getCurrentUser(): Promise<User | null> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error) throw error;
  return user;
}

export async function getSession(): Promise<Session | null> {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();
  if (error) throw error;
  return session;
}

export async function getCurrentUserRole(): Promise<UserRole | null> {
  const session = await getSession();
  if (!session?.user) return getRoleFromCookie();
  const sessionRole = normalizeRole(session.user.user_metadata?.role);

  const { data, error } = await supabase
    .from('users')
    .select('role')
    .eq('id', session.user.id)
    .maybeSingle();

  if (error) {
    if (isUsersTableMissing(error)) {
      return sessionRole || getRoleFromCookie();
    }
    console.error('[authService] Query error from users table:', error);
    throw mapUsersTableError(error);
  }

  const roleValue = normalizeRole(data?.role);
  return roleValue || sessionRole || getRoleFromCookie() || null;
}

export async function ensureCurrentUserRole(role: UserRole): Promise<void> {
  const user = await getCurrentUser();
  if (!user?.email) {
    console.warn('[authService] ensureCurrentUserRole: no current user');
    return;
  }

  const normalizedRole = normalizeRole(role) || 'user';

  const { error } = await supabase.from('users').upsert(
    {
      id: user.id,
      email: user.email,
      role: normalizedRole,
    },
    { onConflict: 'id' }
  );

  if (error) {
    if (isUsersTableMissing(error)) {
      setAuthCookies(normalizedRole);
      return;
    }
    throw mapUsersTableError(error);
  }

  setAuthCookies(normalizedRole);
}

export function subscribeToAuthState(
  callback: (session: Session | null, role: UserRole | null) => void
): () => void {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    void (async () => {
      let role = normalizeRole(session?.user.user_metadata?.role);

      if (!role && session?.user) {
        const { data, error } = await supabase
          .from('users')
          .select('role')
          .eq('id', session.user.id)
          .maybeSingle();
        if (!error) {
          role = normalizeRole(data?.role);
        } else if (isUsersTableMissing(error)) {
          role = normalizeRole(session.user.user_metadata?.role);
        }
      }

      if (role) {
        setAuthCookies(role);
      } else if (!session) {
        clearAuthCookies();
      }

      callback(session, role);
    })();
  });

  return () => subscription.unsubscribe();
}

export async function getUserRoleById(client: SupabaseClient, userId: string): Promise<UserRole | null> {
  const { data: authUser } = await client.auth.getUser();
  const authRole = normalizeRole(authUser.user?.user_metadata?.role);

  const { data, error } = await client.from('users').select('role').eq('id', userId).maybeSingle();
  if (error) {
    if (isUsersTableMissing(error)) return authRole;
    throw mapUsersTableError(error);
  }

  const dbRole = normalizeRole(data?.role);
  return dbRole || authRole || null;
}

export async function upsertUserRole(
  client: SupabaseClient,
  user: { id: string; email: string },
  role: UserRole
): Promise<void> {
  const normalizedRole = normalizeRole(role) || 'user';
  const { error } = await client.from('users').upsert(
    {
      id: user.id,
      email: user.email,
      role: normalizedRole,
    },
    { onConflict: 'id' }
  );

  if (error) {
    if (isUsersTableMissing(error)) return;
    throw mapUsersTableError(error);
  }
}

export async function requireRole(
  client: SupabaseClient,
  userId: string,
  allowedRoles: UserRole[]
): Promise<UserRole | null> {
  const role = await getUserRoleById(client, userId);
  const normalizedAllowed = allowedRoles
    .map((allowedRole) => normalizeRole(allowedRole))
    .filter((allowedRole): allowedRole is UserRole => Boolean(allowedRole));

  if (!role || !normalizedAllowed.includes(role)) return null;
  return role;
}
