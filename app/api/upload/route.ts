import { NextRequest, NextResponse } from 'next/server';
import { uploadFile } from '@/services/uploadService';
import { getErrorMessage } from '@/lib/error';
import { getRequestAuth } from '@/lib/supabaseServer';

export async function POST(req: NextRequest) {
  try {
    const { client, user } = await getRequestAuth(req);
    if (!client || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const fileUrl = await uploadFile(file, user.id, client);
    return NextResponse.json({ url: fileUrl });
  } catch (error: unknown) {
    console.error('POST /api/upload failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
