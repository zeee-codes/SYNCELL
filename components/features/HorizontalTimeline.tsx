'use client';

import { memo } from 'react';
import { motion } from 'framer-motion';
import type { TimelineEvent } from '@/types/domain';
import { MOTION_DURATION, MOTION_EASE } from '@/lib/motion';

interface HorizontalTimelineProps {
  events: TimelineEvent[];
  emptyLabel?: string;
}

const typeColor: Record<string, string> = {
  lab_report: 'bg-cyan-400/20 text-cyan-200 border-cyan-300/40',
  doctor_note: 'bg-violet-400/20 text-violet-200 border-violet-300/40',
  medication: 'bg-emerald-400/20 text-emerald-200 border-emerald-300/40',
};

function HorizontalTimelineComponent({ events, emptyLabel = 'No timeline events yet.' }: HorizontalTimelineProps) {
  if (events.length === 0) {
    return (
      <div className="rounded-2xl border border-white/15 bg-white/10 p-6 text-center text-sm text-slate-300">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex min-w-max gap-4">
        {events.map((event, index) => (
          <motion.article
            key={event.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            whileHover={{ y: -5, scale: 1.01 }}
            whileTap={{ scale: 0.995 }}
            transition={{
              duration: MOTION_DURATION.standard,
              delay: index * 0.04,
              ease: MOTION_EASE.entry,
            }}
            className="glass-panel w-[280px] rounded-3xl border border-white/20 bg-white/[0.09] p-4 backdrop-blur-xl"
          >
            <div
              className={`inline-flex rounded-full border px-2 py-0.5 text-xs ${
                typeColor[event.type] || 'bg-slate-500/20 text-slate-200 border-slate-300/30'
              }`}
            >
              {event.type.replace('_', ' ')}
            </div>
            <h3 className="mt-3 text-sm font-semibold text-white">{event.title}</h3>
            <p className="mt-1 text-xs text-slate-300">{new Date(event.date).toLocaleString()}</p>
            {event.description ? <p className="mt-2 text-sm text-slate-200">{event.description}</p> : null}
          </motion.article>
        ))}
      </div>
    </div>
  );
}

export const HorizontalTimeline = memo(HorizontalTimelineComponent);
