import { supabase } from '@/lib/supabaseClient';

export async function uploadFile(
  file: File,
  userId: string
): Promise<string> {
  const fileExt = file.name.split('.').pop();
  const fileName = `${userId}/${Date.now()}.${fileExt}`;

  const { error } = await supabase.storage
    .from('records')
    .upload(fileName, file);

  if (error) throw error;

  const { data } = supabase.storage
    .from('records')
    .getPublicUrl(fileName);

  return data.publicUrl;
}

export async function deleteFile(fileUrl: string): Promise<void> {
  const fileName = fileUrl.split('/records/')[1];
  
  const { error } = await supabase.storage
    .from('records')
    .remove([fileName]);

  if (error) throw error;
}
