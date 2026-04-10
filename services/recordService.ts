import { supabase } from '@/lib/supabaseClient';
import type { MedicalRecord } from '@/types/domain';
import type { SupabaseClient } from '@supabase/supabase-js';

export async function getRecordsByProfile(profileId: string, client: SupabaseClient = supabase): Promise<MedicalRecord[]> {
  const { data, error } = await client
    .from('records')
    .select('*')
    .eq('profile_id', profileId)
    .order('date', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function createRecord(record: {
  profile_id: string;
  title: string;
  type: string;
  date: string;
  file_url?: string;
  notes?: string;
}, client: SupabaseClient = supabase): Promise<MedicalRecord> {
  const { data, error } = await client
    .from('records')
    .insert(record)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteRecord(recordId: string, client: SupabaseClient = supabase): Promise<void> {
  const { error } = await client
    .from('records')
    .delete()
    .eq('id', recordId);

  if (error) throw error;
}

export async function updateRecord(
  recordId: string,
  updates: Partial<MedicalRecord>,
  client: SupabaseClient = supabase
): Promise<MedicalRecord> {
  const { data, error } = await client
    .from('records')
    .update(updates)
    .eq('id', recordId)
    .select()
    .single();

  if (error) throw error;
  return data;
}
