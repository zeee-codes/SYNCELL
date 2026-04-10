import { supabase } from '@/lib/supabaseClient';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { AppUser } from '@/types/domain';
import { createReportWithTimelineEvent } from '@/services/reportService';

interface Pagination {
  page?: number;
  pageSize?: number;
}

interface CreateLabReportInput {
  patientId: string;
  uploadedBy: string;
  fileUrl: string;
  extractedData?: Record<string, unknown> | null;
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

export async function getLabPatients(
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

export async function createLabReport(
  input: CreateLabReportInput,
  client: SupabaseClient = supabase
) {
  return createReportWithTimelineEvent(
    {
      patientId: input.patientId,
      uploadedBy: input.uploadedBy,
      fileUrl: input.fileUrl,
      extractedData: input.extractedData,
      timelineTitle: 'Lab report uploaded',
      timelineDescription: 'A new lab report has been uploaded.',
      timelineType: 'lab_report',
      timelineDate: new Date().toISOString(),
    },
    client
  );
}
