import { NextRequest, NextResponse } from 'next/server';
import { requireApiRole } from '@/lib/apiAuth';
import { getErrorMessage } from '@/lib/error';
import { createLabReport } from '@/services/labService';
import { uploadFile } from '@/services/uploadService';

export async function POST(req: NextRequest) {
  try {
    const context = await requireApiRole(req, ['lab']);
    if (context instanceof NextResponse) return context;

    const formData = await req.formData();
    const patientId = formData.get('patientId');
    const file = formData.get('file');
    const extractedRaw = formData.get('extractedData');

    if (typeof patientId !== 'string' || !patientId) {
      return NextResponse.json({ error: 'patientId is required' }, { status: 400 });
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'file is required' }, { status: 400 });
    }

    let extractedData: Record<string, unknown> | null = null;
    if (typeof extractedRaw === 'string' && extractedRaw.trim()) {
      try {
        extractedData = JSON.parse(extractedRaw) as Record<string, unknown>;
      } catch {
        return NextResponse.json({ error: 'extractedData must be valid JSON' }, { status: 400 });
      }
    }

    const fileUrl = await uploadFile(file, context.user.id, context.client);
    const created = await createLabReport(
      {
        patientId,
        uploadedBy: context.user.id,
        fileUrl,
        extractedData,
      },
      context.client
    );

    return NextResponse.json(created, { status: 201 });
  } catch (error: unknown) {
    console.error('POST /api/lab/reports failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
