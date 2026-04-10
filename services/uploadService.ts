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
