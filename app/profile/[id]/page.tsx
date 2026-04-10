'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabaseClient';
import type { TimelineItem as TimelineItemType } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { UploadBox } from '@/components/UploadBox';
import { TimelineItem } from '@/components/TimelineItem';
import { safeFetchJson } from '@/lib/safeFetch';

type ViewMode = 'timeline' | 'flow';
const TIMELINE_CHUNK_SIZE = 30;

const FlowChartView = dynamic(
  () => import('@/components/FlowChartView').then((mod) => mod.FlowChartView),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl border border-white/15 bg-white/10 p-6 text-sm text-slate-300">Loading flow view...</div>
    ),
  },
);

export default function ProfilePage() {
  const params = useParams();
  const profileId = String(params?.id || '');
  const router = useRouter();
  const [timeline, setTimeline] = useState<TimelineItemType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<ViewMode>('timeline');
  const [flowEnabled, setFlowEnabled] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [visibleTimelineCount, setVisibleTimelineCount] = useState(TIMELINE_CHUNK_SIZE);
  const realtimeRefreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchTimeline = useCallback(async (background = false) => {
    if (!background) setLoading(true);

    const result = await safeFetchJson<TimelineItemType[]>(`/api/timeline/${profileId}`);
    if (!result.ok || !result.data) {
      setError(result.error?.message || 'Timeline is temporarily unavailable.');
      setLoading(false);
      return;
    }

    setTimeline(result.data);
    if (!background) {
      setVisibleTimelineCount(TIMELINE_CHUNK_SIZE);
    }
    setError('');
    setLoading(false);
  }, [profileId]);

  useEffect(() => {
    const checkAuth = async () => {
      if (!profileId) {
        setError('Invalid profile');
        setLoading(false);
        return;
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }
      await fetchTimeline(false);
    };

    void checkAuth();
  }, [fetchTimeline, profileId, router]);

  useEffect(() => {
    if (!profileId) return;

    const channel = supabase
      .channel(`records:${profileId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'records', filter: `profile_id=eq.${profileId}` },
        () => {
          if (realtimeRefreshTimeoutRef.current) {
            clearTimeout(realtimeRefreshTimeoutRef.current);
          }
          realtimeRefreshTimeoutRef.current = setTimeout(() => {
            void fetchTimeline(true);
          }, 200);
        }
      )
      .subscribe();

    return () => {
      if (realtimeRefreshTimeoutRef.current) {
        clearTimeout(realtimeRefreshTimeoutRef.current);
      }
      void supabase.removeChannel(channel);
    };
  }, [fetchTimeline, profileId]);

  const profile = useMemo(() => timeline[0]?.profile, [timeline]);
  const visibleTimeline = useMemo(
    () => timeline.slice(0, visibleTimelineCount),
    [timeline, visibleTimelineCount],
  );

  const handleTimelineMode = useCallback(() => setMode('timeline'), []);
  const handleFlowMode = useCallback(() => {
    setFlowEnabled(true);
    setMode('flow');
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
        <p className="text-slate-200">Loading timeline...</p>
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/dashboard" className="text-sm text-cyan-300 hover:text-cyan-200">
            ← Back to dashboard
          </Link>
          <h1 className="mt-2 text-3xl font-semibold text-white">{profile?.name || 'Profile'}</h1>
          {profile ? <p className="text-sm text-slate-300">{profile.relation}</p> : null}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={mode === 'timeline' ? 'default' : 'secondary'}
            onClick={handleTimelineMode}
          >
            Timeline View
          </Button>
          <Button variant={mode === 'flow' ? 'default' : 'secondary'} onClick={handleFlowMode}>
            Flow View
          </Button>
          <Button onClick={() => setShowUpload((prev) => !prev)}>+ Upload</Button>
        </div>
      </div>

      {showUpload ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mb-6 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md"
        >
          <UploadBox
            profileId={profileId}
            onCreated={() => {
              setShowUpload(false);
              void fetchTimeline();
            }}
          />
        </motion.div>
      ) : null}

      {error ? <p className="mb-4 rounded-lg bg-rose-500/15 p-3 text-sm text-rose-200">{error}</p> : null}

      {timeline.length === 0 ? (
        <div className="rounded-2xl border border-white/15 bg-white/10 p-10 text-center text-slate-300">
          No records yet.
        </div>
      ) : mode === 'timeline' ? (
        <div className="relative space-y-4 pl-6">
          <div className="absolute left-2 top-2 h-[calc(100%-0.5rem)] w-px bg-cyan-300/30" />
          {visibleTimeline.map((item) => (
            <div key={item.record.id} className="relative">
              <div className="absolute -left-[23px] top-5 h-3 w-3 rounded-full bg-cyan-300 shadow-[0_0_0_4px_rgba(34,211,238,0.2)]" />
              <TimelineItem item={item} />
            </div>
          ))}
          {visibleTimelineCount < timeline.length ? (
            <div className="pt-2">
              <Button
                variant="secondary"
                onClick={() => setVisibleTimelineCount((prev) => prev + TIMELINE_CHUNK_SIZE)}
              >
                Load more timeline events
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <>
          {flowEnabled ? <FlowChartView items={timeline} /> : null}
        </>
      )}

      <div className="mt-8">
        <Link href={`/share/${profileId}`} className="text-sm text-cyan-300 hover:text-cyan-200">
          Open clean share mode →
        </Link>
      </div>
    </main>
  );
}

