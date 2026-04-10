import { supabase } from '@/lib/supabaseClient';
import type { SupabaseClient } from '@supabase/supabase-js';

export async function uploadFile(
  file: File,
  userId: string,
  client: SupabaseClient = supabase
): Promise<string> {
  const fileExt = file.name.split('.').pop();
  const fileName = `${userId}/${Date.now()}.${fileExt}`;

  const { error } = await client.storage
    .from('records')
    .upload(fileName, file);

  if (error) throw error;

  const { data } = client.storage
    .from('records')
    .getPublicUrl(fileName);

  return data.publicUrl;
}

export async function deleteFile(fileUrl: string, client: SupabaseClient = supabase): Promise<void> {
  const fileName = fileUrl.split('/records/')[1];
  
  const { error } = await client.storage
    .from('records')
    .remove([fileName]);

  if (error) throw error;
}

export async function attachFileToEvent(
  eventId: string,
  fileUrl: string,
  client: SupabaseClient = supabase
): Promise<{ id: string; event_id: string; file_url: string; created_at: string }> {
  const { data, error } = await client
    .from('attachments')
    .insert({ event_id: eventId, file_url: fileUrl })
    .select('*')
    .single();

  if (error) throw error;
  return data as { id: string; event_id: string; file_url: string; created_at: string };
}
