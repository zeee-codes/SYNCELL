'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import type { DoctorPatientConnection, TimelineItem as TimelineItemType } from '@/types/domain';
import { Button } from '@/components/ui/button';
import { UploadBox } from '@/components/features/UploadBox';
import { TimelineItem } from '@/components/features/TimelineItem';
import { safeAuthFetchJson } from '@/lib/authFetch';
import { MOTION_DURATION, MOTION_EASE } from '@/lib/motion';
import { getCurrentUser, getCurrentUserRole } from '@/services/authService';
import { subscribeToProfileRecords } from '@/services/timelineService';

type ViewMode = 'timeline' | 'flow';
const TIMELINE_CHUNK_SIZE = 30;

const FlowChartView = dynamic(
  () => import('@/components/features/FlowChartView').then((mod) => mod.FlowChartView),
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
  const [latestConnectionCode, setLatestConnectionCode] = useState('');
  const [connectionLoading, setConnectionLoading] = useState(false);
  const [connectionError, setConnectionError] = useState('');
  const [visibleTimelineCount, setVisibleTimelineCount] = useState(TIMELINE_CHUNK_SIZE);
  const realtimeRefreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchTimeline = useCallback(async (background = false) => {
    if (!background) setLoading(true);

    const result = await safeAuthFetchJson<TimelineItemType[]>(`/api/timeline/${profileId}`);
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
      try {
        const user = await getCurrentUser();
        if (!user) {
          router.push('/login');
          return;
        }

        const role = await getCurrentUserRole();
        if (!role) {
          router.push('/login');
          return;
        }

        if (role === 'doctor') {
          router.push('/doctor/dashboard');
          return;
        }

        if (role === 'lab') {
          router.push('/lab');
          return;
        }

        if (role !== 'user' && role !== 'patient') {
          router.push('/login/user');
          return;
        }

        await fetchTimeline(false);
      } catch (authError: unknown) {
        setError(authError instanceof Error ? authError.message : 'Timeline is temporarily unavailable.');
        setLoading(false);
      }
    };

    void checkAuth();
  }, [fetchTimeline, profileId, router]);

  useEffect(() => {
    if (!profileId) return;

    const unsubscribe = subscribeToProfileRecords(profileId, () => {
      if (realtimeRefreshTimeoutRef.current) {
        clearTimeout(realtimeRefreshTimeoutRef.current);
      }
      realtimeRefreshTimeoutRef.current = setTimeout(() => {
        void fetchTimeline(true);
      }, 200);
    });

    return () => {
      if (realtimeRefreshTimeoutRef.current) {
        clearTimeout(realtimeRefreshTimeoutRef.current);
      }
      unsubscribe();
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

  const generateConnectionCode = useCallback(async () => {
    setConnectionLoading(true);
    setConnectionError('');

    const result = await safeAuthFetchJson<DoctorPatientConnection>('/api/connections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patientProfileId: profileId }),
    });

    setConnectionLoading(false);
    if (!result.ok || !result.data) {
      setConnectionError(result.error?.message || 'Failed to create doctor connection code');
      return;
    }

    setLatestConnectionCode(result.data.connection_code);
  }, [profileId]);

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
          {profile ? (
            <p className="text-sm text-slate-300">
              {profile.dob ? `DOB: ${profile.dob}` : profile.relation || 'Patient profile'}
            </p>
          ) : null}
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
          <Button variant="secondary" loading={connectionLoading} onClick={() => void generateConnectionCode()}>
            Connect Doctor
          </Button>
        </div>
      </div>

      {showUpload ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MOTION_DURATION.standard, ease: MOTION_EASE.entry }}
          className="glass-panel mb-6 rounded-3xl border border-white/20 bg-white/[0.09] p-5 backdrop-blur-xl"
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

      {latestConnectionCode ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MOTION_DURATION.standard, ease: MOTION_EASE.entry }}
          className="glass-panel mb-6 rounded-3xl border border-cyan-300/35 bg-cyan-500/10 p-5 backdrop-blur-xl"
        >
          <p className="text-sm text-cyan-100">Share this code with your doctor to connect this profile:</p>
          <p className="mt-2 text-2xl font-semibold tracking-widest text-cyan-200">{latestConnectionCode}</p>
        </motion.div>
      ) : null}

      {connectionError ? (
        <p className="mb-4 rounded-lg bg-rose-500/15 p-3 text-sm text-rose-200">{connectionError}</p>
      ) : null}

      {error ? <p className="mb-4 rounded-lg bg-rose-500/15 p-3 text-sm text-rose-200">{error}</p> : null}

      {timeline.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MOTION_DURATION.standard, ease: MOTION_EASE.entry }}
          className="glass-panel rounded-3xl border border-white/20 bg-white/[0.09] p-10 text-center text-slate-300"
        >
          No records yet.
        </motion.div>
      ) : mode === 'timeline' ? (
        <div className="relative space-y-4 pl-6">
          <motion.div
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: MOTION_DURATION.complex, ease: MOTION_EASE.entry }}
            className="absolute left-2 top-2 h-[calc(100%-0.5rem)] w-px origin-top bg-gradient-to-b from-cyan-200/75 via-cyan-300/40 to-cyan-300/15"
          />
          {visibleTimeline.map((item, index) => (
            <motion.div
              key={item.record.id}
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                duration: MOTION_DURATION.standard,
                delay: index * 0.04,
                ease: MOTION_EASE.entry,
              }}
              className="relative"
            >
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  duration: MOTION_DURATION.standard,
                  delay: index * 0.04 + 0.08,
                  ease: MOTION_EASE.entry,
                }}
                className="absolute -left-[23px] top-5 h-3 w-3 rounded-full bg-cyan-300 shadow-[0_0_0_4px_rgba(34,211,238,0.2)]"
              />
              <TimelineItem item={item} />
            </motion.div>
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
        <Link href={`/share/${profile?.share_token || profileId}`} className="text-sm text-cyan-300 hover:text-cyan-200">
          Open clean share mode →
        </Link>
      </div>
    </main>
  );
}

