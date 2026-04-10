'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

interface DebugStatus {
  supabaseConfigured: boolean;
  userAuthenticated: boolean;
  databaseConnection: boolean;
  tablesExist: boolean;
  supabaseUrl?: string;
  userId?: string;
  storageBuckets: string[];
  hasRecordsBucket: boolean;
  errors: string[];
}

export default function DebugPage() {
  const [status, setStatus] = useState<DebugStatus>({
    supabaseConfigured: false,
    userAuthenticated: false,
    databaseConnection: false,
    tablesExist: false,
    storageBuckets: [],
    hasRecordsBucket: false,
    errors: [],
  });
  const [loading, setLoading] = useState(true);

  const checkStatus = useCallback(async () => {
    const results: DebugStatus = {
      supabaseConfigured: false,
      userAuthenticated: false,
      databaseConnection: false,
      tablesExist: false,
      storageBuckets: [],
      hasRecordsBucket: false,
      errors: [],
    };

    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      results.supabaseConfigured = Boolean(
        supabaseUrl &&
          supabaseKey &&
          supabaseUrl !== 'https://placeholder.supabase.co' &&
          supabaseKey !== 'placeholder-key',
      );
      results.supabaseUrl = supabaseUrl;

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      results.userAuthenticated = Boolean(user);
      results.userId = user?.id;
      if (authError) results.errors.push(`Auth: ${authError.message}`);

      const { error: dbError } = await supabase.from('profiles').select('*').limit(1);
      results.databaseConnection = !dbError;
      results.tablesExist = !dbError;
      if (dbError) results.errors.push(`Database: ${dbError.message}`);

      const { data: buckets, error: storageError } = await supabase.storage.listBuckets();
      if (storageError) {
        results.errors.push(`Storage: ${storageError.message}`);
      } else {
        results.storageBuckets = (buckets || []).map((bucket) => bucket.name);
        results.hasRecordsBucket = results.storageBuckets.includes('records');
      }
    } catch (error: unknown) {
      results.errors.push(error instanceof Error ? error.message : 'Unexpected debug error');
    }

    setStatus(results);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void checkStatus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [checkStatus]);

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
        <p className="text-slate-200">Checking system status...</p>
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-3xl font-semibold text-white">Syncell Debug Status</h1>
      <div className="space-y-3">
        <StatusCard label="Supabase configuration" ok={status.supabaseConfigured} detail={status.supabaseUrl || ''} />
        <StatusCard
          label="Authentication"
          ok={status.userAuthenticated}
          detail={status.userAuthenticated ? `User ID: ${status.userId}` : 'Not logged in'}
        />
        <StatusCard
          label="Database connection"
          ok={status.databaseConnection}
          detail={status.databaseConnection ? 'Connected' : 'Connection failed'}
        />
        <StatusCard
          label="Storage bucket"
          ok={status.hasRecordsBucket}
          detail={status.storageBuckets.join(', ') || 'None'}
        />
      </div>

      {status.errors.length ? (
        <div className="mt-6 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4">
          <h2 className="mb-2 text-sm font-semibold text-rose-200">Errors</h2>
          <ul className="space-y-1 text-sm text-rose-100">
            {status.errors.map((error) => (
              <li key={error}>• {error}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <button
        onClick={() => void checkStatus()}
        className="mt-6 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-cyan-400"
      >
        Recheck status
      </button>
    </main>
  );
}

function StatusCard({ label, ok, detail }: { label: string; ok: boolean; detail: string }) {
  return (
    <div className="rounded-xl border border-white/15 bg-white/10 p-4">
      <h2 className="font-medium text-white">
        {ok ? '✅' : '❌'} {label}
      </h2>
      <p className="mt-1 text-sm text-slate-300">{detail}</p>
    </div>
  );
}

