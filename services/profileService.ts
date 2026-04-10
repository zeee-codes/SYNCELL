import { supabase } from '@/lib/supabaseClient';
import { Profile } from '@/lib/types';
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
  relation: string,
  client: SupabaseClient = supabase
): Promise<Profile> {
  const { data, error } = await client
    .from('profiles')
    .insert({ user_id: userId, name, relation })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteProfile(profileId: string, client: SupabaseClient = supabase): Promise<void> {
  const { error } = await client
    .from('profiles')
    .delete()
    .eq('id', profileId);

  if (error) throw error;
}
