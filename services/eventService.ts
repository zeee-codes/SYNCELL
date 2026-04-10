import { supabase } from '@/lib/supabaseClient';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  EventCreatorRole,
  MedicalRecord,
  Profile,
  TimelineEvent,
  TimelineItem,
  UserRole,
} from '@/types/domain';
import {
  assertDoctorConnectedToPatientProfile,
  assertUserOwnsPatientProfile,
} from '@/services/connectionService';
import { attachFileToEvent } from '@/services/uploadService';

interface MedicalEventRow {
  id: string;
  patient_profile_id: string;
  created_by: string;
  creator_role: EventCreatorRole;
  title: string;
  description: string | null;
  event_type: string;
  event_date: string;
  created_at: string;
  attachments?: Array<{ file_url: string }> | null;
}

interface CreateMedicalEventInput {
  patientProfileId: string;
  actorId: string;
  actorRole: EventCreatorRole;
  title: string;
  description?: string | null;
  eventType: string;
  eventDate: string;
  fileUrl?: string | null;
}

function isSchemaCacheTableMissing(error: unknown, table: string): boolean {
  const rawMessage =
    error instanceof Error
      ? error.message
      : error && typeof error === 'object' && typeof (error as Record<string, unknown>).message === 'string'
        ? String((error as Record<string, unknown>).message)
        : '';
  const normalized = rawMessage.toLowerCase();
  const target = table.toLowerCase();
  return (
    (normalized.includes('schema cache') || normalized.includes('relation')) &&
    normalized.includes(target)
  );
}

function normalizeRole(role: UserRole | null | undefined): UserRole | null {
  if (!role) return null;
  if (role === 'patient') return 'user';
  return role;
}

function mapEventRowToRecord(row: MedicalEventRow): MedicalRecord {
  const attachmentUrls = (row.attachments || []).map((item) => item.file_url).filter(Boolean);
  return {
    id: row.id,
    profile_id: row.patient_profile_id,
    title: row.title,
    type: row.event_type,
    date: row.event_date,
    file_url: attachmentUrls[0] || null,
    notes: row.description,
    created_by: row.created_by,
    creator_role: row.creator_role,
    attachment_urls: attachmentUrls,
    created_at: row.created_at,
  };
}

export async function listMedicalRecordsByPatientProfile(
  patientProfileId: string,
  client: SupabaseClient = supabase
): Promise<MedicalRecord[]> {
  const { data, error } = await client
    .from('medical_events')
    .select('id, patient_profile_id, created_by, creator_role, title, description, event_type, event_date, created_at, attachments(file_url)')
    .eq('patient_profile_id', patientProfileId)
    .order('event_date', { ascending: false });

  if (error) {
    if (isSchemaCacheTableMissing(error, 'medical_events')) {
      const { data: legacyData, error: legacyError } = await client
        .from('records')
        .select('id, profile_id, title, type, date, file_url, notes, created_at')
        .eq('profile_id', patientProfileId)
        .order('date', { ascending: false });

      if (legacyError) throw legacyError;

      return ((legacyData as Array<{
        id: string;
        profile_id: string;
        title: string;
        type: string;
        date: string;
        file_url: string | null;
        notes: string | null;
        created_at: string;
      }> | null) || []).map((row) => ({
        id: row.id,
        profile_id: row.profile_id,
        title: row.title,
        type: row.type,
        date: row.date,
        file_url: row.file_url,
        notes: row.notes,
        created_by: null,
        creator_role: 'user',
        attachment_urls: row.file_url ? [row.file_url] : [],
        created_at: row.created_at,
      }));
    }
    throw error;
  }
  return ((data as MedicalEventRow[] | null) || []).map(mapEventRowToRecord);
}

export async function listTimelineItemsByPatientProfile(
  patientProfileId: string,
  client: SupabaseClient = supabase
): Promise<TimelineItem[]> {
  const [profile, records] = await Promise.all([
    getPatientProfile(patientProfileId, client),
    listMedicalRecordsByPatientProfile(patientProfileId, client),
  ]);

  if (!profile) return [];
  return records.map((record) => ({ record, profile }));
}

export async function listTimelineEventsByPatientProfile(
  patientProfileId: string,
  client: SupabaseClient = supabase
): Promise<TimelineEvent[]> {
  const [profile, records] = await Promise.all([
    getPatientProfile(patientProfileId, client),
    listMedicalRecordsByPatientProfile(patientProfileId, client),
  ]);

  const patientUserId = profile?.user_id || null;
  return records.map((record) => ({
    id: record.id,
    patient_id: patientUserId,
    patient_profile_id: record.profile_id,
    created_by: record.created_by || '',
    creator_role: record.creator_role || 'user',
    type: record.type,
    title: record.title,
    description: record.notes,
    date: record.date,
    related_report_id: null,
    related_note_id: null,
    attachment_urls: record.attachment_urls,
    created_at: record.created_at,
  }));
}

export async function createMedicalEvent(
  input: CreateMedicalEventInput,
  client: SupabaseClient = supabase
): Promise<MedicalRecord> {
  if (!input.title.trim()) throw new Error('Event title is required.');
  if (!input.eventType.trim()) throw new Error('Event type is required.');

  if (input.actorRole === 'user') {
    await assertUserOwnsPatientProfile(input.actorId, input.patientProfileId, client);
  } else {
    await assertDoctorConnectedToPatientProfile(input.actorId, input.patientProfileId, client);
  }

  const { data: insertedEvent, error: eventError } = await client
    .from('medical_events')
    .insert({
      patient_profile_id: input.patientProfileId,
      created_by: input.actorId,
      creator_role: input.actorRole,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      event_type: input.eventType.trim(),
      event_date: input.eventDate,
    })
    .select('id, patient_profile_id, created_by, creator_role, title, description, event_type, event_date, created_at')
    .single();

  if (eventError) {
    if (isSchemaCacheTableMissing(eventError, 'medical_events')) {
      if (input.actorRole !== 'user') {
        throw new Error('Doctor events require the medical_events table. Run supabase-migration.sql first.');
      }

      const { data: legacyRecord, error: legacyInsertError } = await client
        .from('records')
        .insert({
          profile_id: input.patientProfileId,
          title: input.title.trim(),
          type: input.eventType.trim(),
          date: input.eventDate,
          file_url: input.fileUrl || null,
          notes: input.description?.trim() || null,
        })
        .select('id, profile_id, title, type, date, file_url, notes, created_at')
        .single();

      if (legacyInsertError) throw legacyInsertError;
      return {
        id: legacyRecord.id as string,
        profile_id: legacyRecord.profile_id as string,
        title: legacyRecord.title as string,
        type: legacyRecord.type as string,
        date: legacyRecord.date as string,
        file_url: (legacyRecord.file_url as string | null) || null,
        notes: (legacyRecord.notes as string | null) || null,
        created_by: null,
        creator_role: 'user',
        attachment_urls: legacyRecord.file_url ? [legacyRecord.file_url as string] : [],
        created_at: legacyRecord.created_at as string,
      };
    }
    throw eventError;
  }

  if (input.fileUrl) {
    await attachFileToEvent(insertedEvent.id, input.fileUrl, client);
  }

  const { data: eventWithAttachments, error: fetchError } = await client
    .from('medical_events')
    .select('id, patient_profile_id, created_by, creator_role, title, description, event_type, event_date, created_at, attachments(file_url)')
    .eq('id', insertedEvent.id)
    .single();

  if (fetchError) throw fetchError;
  return mapEventRowToRecord(eventWithAttachments as MedicalEventRow);
}

export async function assertTimelineAccess(
  actorId: string,
  role: UserRole | null,
  patientProfileId: string,
  client: SupabaseClient = supabase
): Promise<void> {
  const normalizedRole = normalizeRole(role);
  if (normalizedRole === 'doctor') {
    await assertDoctorConnectedToPatientProfile(actorId, patientProfileId, client);
    return;
  }

  if (normalizedRole === 'user') {
    await assertUserOwnsPatientProfile(actorId, patientProfileId, client);
    return;
  }

  throw new Error('Forbidden');
}

export async function getPatientProfile(
  patientProfileId: string,
  client: SupabaseClient = supabase
): Promise<Profile | null> {
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', patientProfileId)
    .maybeSingle();

  if (error) throw error;
  return (data as Profile | null) || null;
}
