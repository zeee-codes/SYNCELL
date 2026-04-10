import { NextRequest, NextResponse } from 'next/server';
import { uploadFile } from '@/services/uploadService';
import { getCurrentUser } from '@/services/authService';
import { getErrorMessage } from '@/lib/error';

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const fileUrl = await uploadFile(file, user.id);
    return NextResponse.json({ url: fileUrl });
  } catch (error: unknown) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
