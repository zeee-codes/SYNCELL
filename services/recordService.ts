import { supabase } from '@/lib/supabaseClient';
import { Record } from '@/lib/types';

export async function getRecordsByProfile(profileId: string): Promise<Record[]> {
  const { data, error } = await supabase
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
}): Promise<Record> {
  const { data, error } = await supabase
    .from('records')
    .insert(record)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteRecord(recordId: string): Promise<void> {
  const { error } = await supabase
    .from('records')
    .delete()
    .eq('id', recordId);

  if (error) throw error;
}

export async function updateRecord(
  recordId: string,
  updates: Partial<Record>
): Promise<Record> {
  const { data, error } = await supabase
    .from('records')
    .update(updates)
    .eq('id', recordId)
    .select()
    .single();

  if (error) throw error;
  return data;
}
