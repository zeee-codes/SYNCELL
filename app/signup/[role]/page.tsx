'use client';

import { useParams } from 'next/navigation';
import { RoleAuthForm } from '@/components/features/RoleAuthForm';
import type { UserRole } from '@/types/domain';

function normalizeRole(role: string): UserRole | null {
  if (role === 'patient') return 'user';
  if (role === 'user' || role === 'doctor' || role === 'lab') return role;
  return null;
}

export default function RoleSignupPage() {
  const params = useParams();
  const roleParam = String(params?.role || '');
  const role = normalizeRole(roleParam);

  if (!role) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-2xl items-center justify-center px-4 text-center">
        <p className="rounded-lg bg-rose-500/15 p-4 text-rose-200">Invalid role route.</p>
      </main>
    );
  }

  return <RoleAuthForm role={role} mode="signup" />;
}
