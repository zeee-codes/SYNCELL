import { supabase } from '@/lib/supabaseClient';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Profile, TimelineEvent, TimelineItem } from '@/types/domain';
import {
  listTimelineEventsByPatientProfile,
  listTimelineItemsByPatientProfile,
} from '@/services/eventService';

interface Pagination {
  page?: number;
  pageSize?: number;
}

export async function getTimeline(
  profileId: string,
  client: SupabaseClient = supabase
): Promise<TimelineItem[]> {
  return listTimelineItemsByPatientProfile(profileId, client);
}

export async function getAllTimelinesForUser(
  userId: string,
  client: SupabaseClient = supabase
): Promise<TimelineItem[]> {
  const { data: profiles, error } = await client
    .from('profiles')
    .select('id')
    .eq('user_id', userId);

  if (error) throw error;
  if (!profiles || profiles.length === 0) return [];

  const profileTimelines = await Promise.all(
    profiles.map((profile) => listTimelineItemsByPatientProfile(profile.id as string, client))
  );

  return profileTimelines.flat().sort((a, b) => new Date(b.record.date).getTime() - new Date(a.record.date).getTime());
}

export async function getPatientTimelineEvents(
  patientProfileId: string,
  pagination: Pagination = {},
  client: SupabaseClient = supabase
): Promise<TimelineEvent[]> {
  const events = await listTimelineEventsByPatientProfile(patientProfileId, client);
  const page = Math.max(1, Number.isFinite(pagination.page || 1) ? Number(pagination.page) : 1);
  const pageSize = Math.min(100, Math.max(1, Number.isFinite(pagination.pageSize || 20) ? Number(pagination.pageSize) : 20));
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  return events.slice(start, end);
}

export function subscribeToPatientTimeline(
  patientProfileId: string,
  onChange: () => void
): () => void {
  const channel = supabase
    .channel(`medical-events:${patientProfileId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'medical_events', filter: `patient_profile_id=eq.${patientProfileId}` },
      onChange
    )
    .subscribe();

  const attachmentChannel = supabase
    .channel(`medical-event-attachments:${patientProfileId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'attachments' },
      () => {
        // Attachment rows do not include patient_profile_id directly, so refresh timeline on any attachment write.
        onChange();
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
    void supabase.removeChannel(attachmentChannel);
  };
}

export function subscribeToProfileRecords(profileId: string, onChange: () => void): () => void {
  return subscribeToPatientTimeline(profileId, onChange);
}

interface SharedTimelineRpcRow {
  record_id: string;
  profile_id: string;
  title: string;
  type: string;
  date: string;
  file_url: string | null;
  notes: string | null;
  created_at: string;
  profile_name: string;
  profile_relation: string | null;
}

function isMissingSchemaObject(error: unknown, objectName: string): boolean {
  const rawMessage =
    error instanceof Error
      ? error.message
      : error && typeof error === 'object' && typeof (error as Record<string, unknown>).message === 'string'
        ? String((error as Record<string, unknown>).message)
        : '';
  const normalized = rawMessage.toLowerCase();
  return (
    (normalized.includes('schema cache') || normalized.includes('relation') || normalized.includes('function')) &&
    normalized.includes(objectName.toLowerCase())
  );
}

export async function getSharedTimelineByToken(
  token: string,
  client: SupabaseClient = supabase
): Promise<TimelineItem[]> {
  const { data, error } = await client.rpc('get_shared_timeline', { p_share_token: token });
  if (error) {
    if (!isMissingSchemaObject(error, 'get_shared_timeline')) {
      throw error;
    }

    const { data: profile, error: profileError } = await client
      .from('profiles')
      .select('id, name, relation, created_at')
      .eq('share_token', token)
      .eq('is_share_enabled', true)
      .maybeSingle();

    if (profileError) throw profileError;
    if (!profile) return [];

    const { data: records, error: recordsError } = await client
      .from('records')
      .select('id, profile_id, title, type, date, file_url, notes, created_at')
      .eq('profile_id', profile.id)
      .order('date', { ascending: false });

    if (recordsError) throw recordsError;

    const profileItem: Profile = {
      id: profile.id as string,
      user_id: '',
      name: profile.name as string,
      dob: null,
      age: null,
      gender: null,
      relation: (profile.relation as string | null) || null,
      share_token: null,
      is_share_enabled: false,
      created_at: profile.created_at as string,
    };

    return ((records as Array<{
      id: string;
      profile_id: string;
      title: string;
      type: string;
      date: string;
      file_url: string | null;
      notes: string | null;
      created_at: string;
    }> | null) || []).map((record) => ({
      record: {
        id: record.id,
        profile_id: record.profile_id,
        title: record.title,
        type: record.type,
        date: record.date,
        file_url: record.file_url,
        notes: record.notes,
        created_by: null,
        creator_role: 'user',
        attachment_urls: record.file_url ? [record.file_url] : [],
        created_at: record.created_at,
      },
      profile: profileItem,
    }));
  }

  const rows = (data as SharedTimelineRpcRow[] | null) || [];
  return rows.map((item) => {
    const profile: Profile = {
      id: item.profile_id,
      user_id: '',
      name: item.profile_name,
      dob: null,
      age: null,
      gender: null,
      relation: item.profile_relation,
      share_token: null,
      is_share_enabled: false,
      created_at: item.created_at,
    };

    return {
      record: {
        id: item.record_id,
        profile_id: item.profile_id,
        title: item.title,
        type: item.type,
        date: item.date,
        file_url: item.file_url,
        notes: item.notes,
        created_by: null,
        creator_role: null,
        attachment_urls: item.file_url ? [item.file_url] : [],
        created_at: item.created_at,
      },
      profile,
    };
  });
}
