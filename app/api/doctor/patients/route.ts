import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/apiAuth';
import { getErrorMessage } from '@/lib/error';
import { listDoctorConnectedPatients } from '@/services/connectionService';

export async function GET(req: NextRequest) {
  try {
    const context = await requireApiRole(req, ['doctor']);
    if (context instanceof NextResponse) return context;

    const connectedPatients = await listDoctorConnectedPatients(context.user.id, context.client);
    return NextResponse.json(connectedPatients);
  } catch (error: unknown) {
    console.error('GET /api/doctor/patients failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
