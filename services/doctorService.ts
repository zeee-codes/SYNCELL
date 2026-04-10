import { supabase } from '@/lib/supabaseClient';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { AppUser, DoctorNote, TimelineEvent } from '@/types/domain';

interface Pagination {
  page?: number;
  pageSize?: number;
}

interface CreateDoctorNoteInput {
  doctorId: string;
  patientId: string;
  note: string;
}

const DEFAULT_PAGE_SIZE = 20;

function getRange({ page = 1, pageSize = DEFAULT_PAGE_SIZE }: Pagination) {
  const safePage = Number.isFinite(page) ? page : 1;
  const safePageSize = Number.isFinite(pageSize) ? pageSize : DEFAULT_PAGE_SIZE;
  const normalizedPage = Math.max(1, safePage);
  const normalizedPageSize = Math.min(100, Math.max(1, safePageSize));
  const from = (normalizedPage - 1) * normalizedPageSize;
  const to = from + normalizedPageSize - 1;
  return { from, to };
}

export async function getDoctorPatients(
  pagination: Pagination = {},
  client: SupabaseClient = supabase
): Promise<AppUser[]> {
  const { from, to } = getRange(pagination);
  const { data, error } = await client
    .from('users')
    .select('*')
    .in('role', ['user', 'patient'])
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) throw error;
  return (data as AppUser[] | null) || [];
}

export async function listDoctorNotes(
  patientId: string,
  pagination: Pagination = {},
  client: SupabaseClient = supabase
): Promise<DoctorNote[]> {
  const { from, to } = getRange(pagination);
  const { data, error } = await client
    .from('doctor_notes')
    .select('*')
    .eq('patient_id', patientId)
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) throw error;
  return (data as DoctorNote[] | null) || [];
}

export async function createDoctorNoteWithTimeline(
  input: CreateDoctorNoteInput,
  client: SupabaseClient = supabase
): Promise<{ note: DoctorNote; timelineEvent: TimelineEvent }> {
  const { data: noteData, error: noteError } = await client
    .from('doctor_notes')
    .insert({
      doctor_id: input.doctorId,
      patient_id: input.patientId,
      note: input.note,
    })
    .select('*')
    .single();

  if (noteError) throw noteError;

  const { data: eventData, error: eventError } = await client
    .from('timeline_events')
    .insert({
      patient_id: input.patientId,
      type: 'doctor_note',
      title: 'Doctor note',
      description: input.note,
      date: new Date().toISOString(),
      related_note_id: noteData.id,
    })
    .select('*')
    .single();

  if (eventError) throw eventError;

  return {
    note: noteData as DoctorNote,
    timelineEvent: eventData as TimelineEvent,
  };
}
