import { NextRequest, NextResponse } from 'next/server';
import { getErrorMessage } from '@/lib/error';
import { getApiAuthContext } from '@/lib/apiAuth';

export async function GET(req: NextRequest) {
  try {
    const context = await getApiAuthContext(req);
    if (context instanceof NextResponse) return context;

    return NextResponse.json({
      user: {
        id: context.user.id,
        email: context.user.email,
      },
      role: context.role,
    });
  } catch (error: unknown) {
    console.error('GET /api/auth/me failed', error);
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
