import { supabase } from '@/lib/supabaseClient';
import { Profile, TimelineItem } from '@/lib/types';

interface TimelineRow {
  id: string;
  profile_id: string;
  title: string;
  type: string;
  date: string;
  file_url: string | null;
  notes: string | null;
  created_at: string;
  profile: Profile;
}

export async function getTimeline(profileId: string): Promise<TimelineItem[]> {
  const { data, error } = await supabase
    .from('records')
    .select('*, profile:profiles(*)')
    .eq('profile_id', profileId)
    .order('date', { ascending: false });

  if (error) throw error;

  return ((data as TimelineRow[] | null) || []).map((item) => ({
    record: {
      id: item.id,
      profile_id: item.profile_id,
      title: item.title,
      type: item.type,
      date: item.date,
      file_url: item.file_url,
      notes: item.notes,
      created_at: item.created_at,
    },
    profile: item.profile,
  }));
}

export async function getAllTimelinesForUser(userId: string): Promise<TimelineItem[]> {
  const { data, error } = await supabase
    .from('records')
    .select('*, profile:profiles!inner(*)')
    .eq('profile.user_id', userId)
    .order('date', { ascending: false });

  if (error) throw error;

  return ((data as TimelineRow[] | null) || []).map((item) => ({
    record: {
      id: item.id,
      profile_id: item.profile_id,
      title: item.title,
      type: item.type,
      date: item.date,
      file_url: item.file_url,
      notes: item.notes,
      created_at: item.created_at,
    },
    profile: item.profile,
  }));
}
