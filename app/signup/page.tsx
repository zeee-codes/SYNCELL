'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { safeAuthFetchJson } from '@/lib/authFetch';

export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const router = useRouter();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });

    if (signUpError) {
      console.error('Signup failed', signUpError);
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    if (data.session) {
      try {
        const existingProfilesResult = await safeAuthFetchJson<Array<{ id: string }>>('/api/profiles');
        const existingProfiles =
          existingProfilesResult.ok && existingProfilesResult.data ? existingProfilesResult.data : [];

        if (existingProfiles.length === 0) {
          const displayName = email.split('@')[0] || 'My Profile';
          const createProfileResult = await safeAuthFetchJson<{ id: string }>('/api/profiles', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: displayName, relation: 'self' }),
          });

          if (!createProfileResult.ok) {
            throw new Error(createProfileResult.error?.message || 'Failed to create profile');
          }
        }
      } catch (profileError: unknown) {
        console.error('Auto profile creation after signup failed', profileError);
      }

      router.push('/dashboard');
      return;
    }

    setSuccess('Signup successful. Check your inbox to verify your email before logging in.');
    setLoading(false);
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <Card className="p-8">
          <h1 className="text-center text-3xl font-semibold text-white">Create your account</h1>
          <p className="mt-2 text-center text-sm text-slate-300">
            Start with a private health timeline in minutes.
          </p>
          <form onSubmit={handleSignup} className="mt-6 space-y-4">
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
                onChange={(e) => setEmail(e.target.value)}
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
                onChange={(e) => setPassword(e.target.value)}
              />
              <p className="mt-1 text-xs text-slate-300">At least 6 characters</p>
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Creating account...' : 'Sign up'}
            </Button>
            <p className="text-center text-sm text-slate-300">
              Already have an account?{' '}
              <Link href="/login" className="text-cyan-300 hover:text-cyan-200">
                Sign in
              </Link>
            </p>
          </form>
        </Card>
      </div>
    </div>
  );
}
