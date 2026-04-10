'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import type { TimelineItem } from '@/lib/types';

const typeIcons: Record<string, string> = {
  lab: '🧪',
  doctor: '👨‍⚕️',
  meds: '💊',
  vaccine: '💉',
  surgery: '🏥',
};

export default function SharePage() {
  const params = useParams();
  const id = String(params?.id || '');
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchTimeline = useCallback(async () => {
    try {
      const response = await fetch(`/api/timeline/${id}`);
      if (!response.ok) throw new Error('Failed to fetch timeline');
      const data = (await response.json()) as TimelineItem[];
      setTimeline(data);
    } catch (fetchError: unknown) {
      setError(fetchError instanceof Error ? fetchError.message : 'Failed to fetch timeline');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void fetchTimeline();
  }, [fetchTimeline]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-slate-200">Loading shared timeline...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <p className="rounded-lg bg-rose-500/15 p-4 text-rose-200">{error}</p>
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-semibold text-white">{timeline[0]?.profile?.name || 'Timeline'}</h1>
        <p className="mt-1 text-sm text-slate-300">{timeline[0]?.profile?.relation || 'Shared profile'}</p>
      </div>
      <div className="space-y-3">
        {timeline.map((item) => (
          <article
            key={item.record.id}
            className="rounded-2xl border border-white/15 bg-slate-950/50 p-5 backdrop-blur"
          >
            <div className="text-2xl">{typeIcons[item.record.type] || '📄'}</div>
            <h2 className="mt-2 text-base font-semibold text-white">{item.record.title}</h2>
            <p className="text-sm text-slate-300">{new Date(item.record.date).toLocaleDateString()}</p>
            {item.record.notes ? <p className="mt-2 text-sm text-slate-200">{item.record.notes}</p> : null}
            {item.record.file_url ? (
              <a
                href={item.record.file_url}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-sm text-cyan-300 hover:text-cyan-200"
              >
                View file
              </a>
            ) : null}
          </article>
        ))}
      </div>
    </main>
  );
}

