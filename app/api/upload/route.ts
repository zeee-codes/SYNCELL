import { NextRequest, NextResponse } from 'next/server';
import { uploadFile } from '@/services/uploadService';
import { getErrorMessage } from '@/lib/error';
import { requireApiRole } from '@/lib/apiAuth';

export async function POST(req: NextRequest) {
  try {
    const context = await requireApiRole(req, ['user', 'doctor', 'lab']);
    if (context instanceof NextResponse) return context;

    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const fileUrl = await uploadFile(file, context.user.id, context.client);
    return NextResponse.json({ url: fileUrl });
  } catch (error: unknown) {
    console.error('POST /api/upload failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
