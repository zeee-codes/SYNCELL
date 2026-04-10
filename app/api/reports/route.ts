import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/apiAuth';
import { getErrorMessage } from '@/lib/error';
import { listReportsByPatient } from '@/services/reportService';

export async function GET(req: NextRequest) {
  try {
    const context = await requireApiRole(req, ['user', 'doctor', 'lab']);
    if (context instanceof NextResponse) return context;

    const { searchParams } = new URL(req.url);
    const requestedPatientId = searchParams.get('patientId');
    const page = Number(searchParams.get('page') || '1');
    const pageSize = Number(searchParams.get('pageSize') || '20');

    const patientId = requestedPatientId || context.user.id;
    if (context.role === 'user' && patientId !== context.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    if (context.role === 'doctor') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const reports = await listReportsByPatient(patientId, { page, pageSize }, context.client);
    return NextResponse.json(reports);
  } catch (error: unknown) {
    console.error('GET /api/reports failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
