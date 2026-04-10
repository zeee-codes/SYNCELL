import { supabase } from '@/lib/supabaseClient';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Report, TimelineEvent } from '@/types/domain';

interface Pagination {
  page?: number;
  pageSize?: number;
}

interface CreateReportInput {
  patientId: string;
  uploadedBy: string;
  fileUrl: string;
  extractedData?: Record<string, unknown> | null;
  timelineTitle: string;
  timelineDescription?: string | null;
  timelineType?: string;
  timelineDate?: string;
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

export async function listReportsByPatient(
  patientId: string,
  pagination: Pagination = {},
  client: SupabaseClient = supabase
): Promise<Report[]> {
  const { from, to } = getRange(pagination);
  const { data, error } = await client
    .from('reports')
    .select('*')
    .eq('patient_id', patientId)
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) throw error;
  return (data as Report[] | null) || [];
}

export async function createReportWithTimelineEvent(
  input: CreateReportInput,
  client: SupabaseClient = supabase
): Promise<{ report: Report; timelineEvent: TimelineEvent }> {
  const { data: reportData, error: reportError } = await client
    .from('reports')
    .insert({
      patient_id: input.patientId,
      uploaded_by: input.uploadedBy,
      file_url: input.fileUrl,
      extracted_data: input.extractedData ?? null,
    })
    .select('*')
    .single();

  if (reportError) throw reportError;

  const { data: eventData, error: eventError } = await client
    .from('timeline_events')
    .insert({
      patient_id: input.patientId,
      type: input.timelineType || 'lab_report',
      title: input.timelineTitle,
      description: input.timelineDescription || null,
      date: input.timelineDate || new Date().toISOString(),
      related_report_id: reportData.id,
    })
    .select('*')
    .single();

  if (eventError) throw eventError;

  return {
    report: reportData as Report,
    timelineEvent: eventData as TimelineEvent,
  };
}
