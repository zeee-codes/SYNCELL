'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { safeAuthFetchJson } from '@/lib/authFetch';

interface CreatedProfile {
  id: string;
}

export default function NewProfilePage() {
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('self');
  const [dob, setDob] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    const result = await safeAuthFetchJson<CreatedProfile>('/api/profiles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, relation, dob: dob || null }),
    });

    try {
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message || 'Failed to create profile');
      }

      const profile = result.data;
      router.push(`/profile/${profile.id}`);
    } catch (submitError: unknown) {
      console.error('New profile submission failed', submitError);
      setError('Failed to create profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Card className="p-8">
        <Link href="/dashboard" className="text-sm text-cyan-300 hover:text-cyan-200">
          ← Back to dashboard
        </Link>
        <h1 className="mt-4 text-2xl font-semibold text-white">Create new profile</h1>
        {error ? <p className="mt-4 rounded-lg bg-rose-500/15 p-3 text-sm text-rose-200">{error}</p> : null}
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="name" className="mb-1 block text-sm text-slate-200">
              Name
            </label>
            <Input
              id="name"
              type="text"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. John Doe"
            />
          </div>
          <div>
            <label htmlFor="relation" className="mb-1 block text-sm text-slate-200">
              Relation
            </label>
            <select
              id="relation"
              value={relation}
              onChange={(event) => setRelation(event.target.value)}
              className="h-11 w-full rounded-xl border border-slate-400/30 bg-slate-950/40 px-3 text-sm text-slate-50 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/40"
            >
              <option value="self">Self</option>
              <option value="spouse">Spouse</option>
              <option value="child">Child</option>
              <option value="parent">Parent</option>
              <option value="sibling">Sibling</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label htmlFor="dob" className="mb-1 block text-sm text-slate-200">
              Date of birth (optional)
            </label>
            <Input
              id="dob"
              type="date"
              value={dob}
              onChange={(event) => setDob(event.target.value)}
            />
          </div>
          <div className="flex gap-3">
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? 'Creating...' : 'Create Profile'}
            </Button>
            <Link href="/dashboard" className="flex-1">
              <Button variant="secondary" className="w-full">
                Cancel
              </Button>
            </Link>
          </div>
        </form>
      </Card>
    </main>
  );
}

