'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabaseClient';
import { safeAuthFetchJson } from '@/lib/authFetch';
import type { Profile } from '@/lib/types';
import { ProfileCard } from '@/components/ProfileCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';

const FALLBACK_API_ERROR = 'We could not reach the server. Please try again.';

export default function DashboardPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('self');
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const fetchProfiles = useCallback(async (): Promise<Profile[]> => {
    const result = await safeAuthFetchJson<Profile[]>('/api/profiles');
    if (!result.ok || !result.data) {
      console.error('Dashboard profile fetch failed', result.error);
      setError(result.error?.message || FALLBACK_API_ERROR);
      setLoading(false);
      return [];
    }

    setProfiles(result.data);
    setLoading(false);
    return result.data;
  }, []);

  useEffect(() => {
    const checkUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }
      await fetchProfiles();
    };

    void checkUser();
  }, [fetchProfiles, router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  const createProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setCreating(true);

    const result = await safeAuthFetchJson<Profile>('/api/profiles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, relation }),
    });

    try {
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message || FALLBACK_API_ERROR);
      }

      const profile = result.data;
      setProfiles((prev) => [profile, ...prev]);
      setOpen(false);
      setName('');
      setRelation('self');
    } catch (createError: unknown) {
      console.error('Dashboard profile creation failed', createError);
      setError(createError instanceof Error ? createError.message : 'Failed to create profile');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
        <p className="text-slate-200">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-white">Profiles</h1>
          <p className="mt-1 text-sm text-slate-300">Manage timelines for yourself and family.</p>
        </div>
        <div className="flex items-center gap-2">
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>+ Add Profile</Button>
            </DialogTrigger>
            <DialogContent>
              <h2 className="text-xl font-semibold text-white">Create profile</h2>
              <form onSubmit={createProfile} className="mt-4 space-y-4">
                <div>
                  <label className="mb-1 block text-sm text-slate-200">Name</label>
                  <Input value={name} onChange={(event) => setName(event.target.value)} required />
                </div>
                <div>
                  <label className="mb-1 block text-sm text-slate-200">Relation</label>
                  <select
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
                <Button type="submit" disabled={creating} className="w-full">
                  {creating ? 'Creating...' : 'Create Profile'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
          <Button variant="secondary" onClick={handleLogout}>
            Logout
          </Button>
        </div>
      </div>

      {error ? <p className="mb-4 rounded-lg bg-rose-500/15 p-3 text-sm text-rose-200">{error}</p> : null}

      {profiles.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="rounded-2xl border border-white/15 bg-white/10 p-10 text-center backdrop-blur-md"
        >
          <p className="text-slate-200">No profiles yet. Create your first one.</p>
        </motion.div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {profiles.map((profile) => (
            <ProfileCard key={profile.id} profile={profile} />
          ))}
        </div>
      )}
    </main>
  );
}

