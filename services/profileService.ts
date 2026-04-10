import { supabase } from '@/lib/supabaseClient';
import type { Profile } from '@/types/domain';
import type { SupabaseClient } from '@supabase/supabase-js';

export async function getProfiles(userId: string, client: SupabaseClient = supabase): Promise<Profile[]> {
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getProfileById(profileId: string, client: SupabaseClient = supabase): Promise<Profile | null> {
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', profileId)
    .single();

  if (error) throw error;
  return data;
}

export async function createProfile(
  userId: string,
  name: string,
  relation: string | null,
  dob: string | null = null,
  client: SupabaseClient = supabase
): Promise<Profile> {
  const basePayload = { user_id: userId, name, relation };
  const payloadWithDob = dob ? { ...basePayload, dob } : basePayload;

  const primaryInsert = await client
    .from('profiles')
    .insert(payloadWithDob)
    .select()
    .single();

  if (!primaryInsert.error && primaryInsert.data) {
    return primaryInsert.data;
  }

  // Backward compatibility: if DB has not added `dob` column yet, retry without it.
  if (dob && primaryInsert.error && String(primaryInsert.error.message).toLowerCase().includes('dob')) {
    const fallbackInsert = await client
      .from('profiles')
      .insert(basePayload)
      .select()
      .single();

    if (fallbackInsert.error) throw fallbackInsert.error;
    return fallbackInsert.data;
  }

  throw primaryInsert.error;
}

export async function deleteProfile(profileId: string, client: SupabaseClient = supabase): Promise<void> {
  const { error } = await client
    .from('profiles')
    .delete()
    .eq('id', profileId);

  if (error) throw error;
}
