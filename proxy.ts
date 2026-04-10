import { NextRequest, NextResponse } from 'next/server';
import type { UserRole } from '@/types/domain';

const AUTH_COOKIE = 'syncell_auth';
const ROLE_COOKIE = 'syncell_role';

function getRoleLogin(role: UserRole): string {
  return `/login/${role}`;
}

function asRole(value: string | undefined): UserRole | null {
  if (value === 'patient') return 'user';
  if (value === 'doctor' || value === 'lab' || value === 'user') return value;
  return null;
}

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isAuthenticated = request.cookies.get(AUTH_COOKIE)?.value === '1';
  const role = asRole(request.cookies.get(ROLE_COOKIE)?.value);

  const isPublic =
    pathname === '/' ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/signup') ||
    pathname === '/pricing' ||
    pathname.startsWith('/share/') ||
    pathname === '/debug';

  if (isPublic) return NextResponse.next();

  if (pathname.startsWith('/doctor')) {
    if (!isAuthenticated) {
      return NextResponse.redirect(new URL(getRoleLogin('doctor'), request.url));
    }
    if (role && role !== 'doctor') {
      return NextResponse.redirect(new URL(getRoleLogin('doctor'), request.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith('/lab')) {
    if (!isAuthenticated) {
      return NextResponse.redirect(new URL(getRoleLogin('lab'), request.url));
    }
    if (role && role !== 'lab') {
      return NextResponse.redirect(new URL(getRoleLogin('lab'), request.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith('/dashboard') || pathname.startsWith('/profile')) {
    if (!isAuthenticated) {
      return NextResponse.redirect(new URL(getRoleLogin('user'), request.url));
    }
    if (role && role !== 'user') {
      return NextResponse.redirect(new URL(getRoleLogin('user'), request.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
