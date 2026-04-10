'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { UserRole } from '@/types/domain';
import { ensureCurrentUserRole, signInWithRole, signUpWithRole } from '@/services/authService';
import { safeAuthFetchJson } from '@/lib/authFetch';

interface RoleAuthFormProps {
  role: UserRole;
  mode: 'login' | 'signup';
}

function roleTitle(role: UserRole): string {
  if (role === 'doctor') return 'Doctor';
  if (role === 'lab') return 'Lab';
  return 'User';
}

function roleHome(role: UserRole): string {
  if (role === 'doctor') return '/doctor/dashboard';
  if (role === 'lab') return '/lab';
  return '/dashboard';
}

export function RoleAuthForm({ role, mode }: RoleAuthFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const router = useRouter();

  const isSignup = mode === 'signup';

  const getErrorMessage = (value: unknown): string => {
    if (value instanceof Error && value.message) return value.message;
    if (value && typeof value === 'object') {
      const maybeMessage = 'message' in value ? (value as { message?: unknown }).message : null;
      if (typeof maybeMessage === 'string' && maybeMessage.trim()) return maybeMessage;
    }
    return `${mode} failed`;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      if (isSignup) {
        const data = await signUpWithRole({
          email,
          password,
          role,
          emailRedirectTo: `${window.location.origin}/login/${role}`,
        });

        if (data.session) {
          await ensureCurrentUserRole(role);
          const bootstrapResult = await safeAuthFetchJson<{ ok: boolean }>('/api/auth/bootstrap', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role }),
          });
          if (!bootstrapResult.ok) {
            throw new Error(bootstrapResult.error?.message || 'Failed to finalize account setup');
          }
          router.push(roleHome(role));
          return;
        }

        setSuccess('Signup successful. Check your email to verify your account.');
        setLoading(false);
        return;
      }

      await signInWithRole(email, password, role);
      const bootstrapResult = await safeAuthFetchJson<{ ok: boolean }>('/api/auth/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      if (!bootstrapResult.ok) {
        throw new Error(bootstrapResult.error?.message || 'Failed to sync account role');
      }

      router.push(roleHome(role));
    } catch (submitError: unknown) {
      console.error(`${mode} failed for ${role}`, submitError);
      setError(getErrorMessage(submitError));
      setLoading(false);
      return;
    }

    setLoading(false);
  };

  const alternatePath = isSignup ? `/login/${role}` : `/signup/${role}`;
  const alternateLabel = isSignup ? 'Already have an account? Sign in' : "Don't have an account? Sign up";

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <Card className="p-8">
          <h1 className="text-center text-3xl font-semibold text-white">
            {isSignup ? `Create ${roleTitle(role)} account` : `${roleTitle(role)} sign in`}
          </h1>
          <p className="mt-2 text-center text-sm text-slate-300">
            {isSignup ? `Create your ${role} workspace.` : `Sign in to your ${role} workspace.`}
          </p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error ? <p className="rounded-lg bg-rose-500/15 p-3 text-sm text-rose-200">{error}</p> : null}
            {success ? <p className="rounded-lg bg-emerald-500/15 p-3 text-sm text-emerald-200">{success}</p> : null}
            <div>
              <label htmlFor="email" className="mb-1 block text-sm text-slate-200">
                Email
              </label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1 block text-sm text-slate-200">
                Password
              </label>
              <Input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" loading={loading} disabled={loading}>
              {isSignup ? 'Create account' : 'Sign in'}
            </Button>
            <p className="text-center text-sm text-slate-300">
              <Link href={alternatePath} className="text-cyan-300 hover:text-cyan-200">
                {alternateLabel}
              </Link>
            </p>
          </form>
        </Card>
      </div>
    </div>
  );
}
