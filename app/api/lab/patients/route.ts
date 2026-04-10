import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/apiAuth';
import { getErrorMessage } from '@/lib/error';
import { getLabPatients } from '@/services/labService';

export async function GET(req: NextRequest) {
  try {
    const context = await requireApiRole(req, ['lab']);
    if (context instanceof NextResponse) return context;

    const { searchParams } = new URL(req.url);
    const page = Number(searchParams.get('page') || '1');
    const pageSize = Number(searchParams.get('pageSize') || '20');
    const patients = await getLabPatients({ page, pageSize }, context.client);
    return NextResponse.json(patients);
  } catch (error: unknown) {
    console.error('GET /api/lab/patients failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
