'use client';

import { memo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import type { TimelineItem as TimelineItemType } from '@/types/domain';
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion";

const typeIcons: Record<string, string> = {
  lab: "🧪",
  doctor: "👨‍⚕️",
  meds: "💊",
  vaccine: "💉",
  surgery: "🏥",
};

function TimelineItemComponent({
  item,
}: {
  item: TimelineItemType;
}) {
  const [open, setOpen] = useState(false);
  const cardLayoutId = `timeline-card-${item.record.id}`;

  return (
    <>
      <motion.button
        type="button"
        layoutId={cardLayoutId}
        onClick={() => setOpen(true)}
        whileHover={{ y: -3, scale: 1.01 }}
        whileTap={{ scale: 0.995 }}
        transition={{ duration: MOTION_DURATION.micro, ease: MOTION_EASE.transition }}
        className="glass-panel group relative w-full rounded-3xl border border-white/20 bg-white/[0.09] p-5 text-left backdrop-blur-xl transition-all duration-[var(--motion-standard)] hover:border-cyan-200/45 hover:shadow-[0_24px_70px_-34px_rgba(56,189,248,0.8)]"
      >
        <div className="mb-2 text-2xl">{typeIcons[item.record.type] || "📄"}</div>
        <h3 className="text-base font-semibold text-white">{item.record.title}</h3>
        <p className="mt-1 text-sm text-slate-300">
          {new Date(item.record.date).toLocaleDateString()}
        </p>
        {item.record.creator_role ? (
          <p className="mt-1 text-xs text-cyan-300">
            Added by {item.record.creator_role === 'doctor' ? 'doctor' : 'account owner'}
          </p>
        ) : null}
        {item.record.notes ? (
          <p className="mt-3 max-h-[4.5rem] overflow-hidden text-sm leading-relaxed text-slate-200">
            {item.record.notes}
          </p>
        ) : null}
        {item.record.file_url ? (
          <span className="mt-3 inline-block text-sm text-cyan-300 transition-colors duration-[var(--motion-standard)] group-hover:text-cyan-200">
            View file
          </span>
        ) : null}
      </motion.button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: MOTION_DURATION.standard, ease: MOTION_EASE.transition }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/72 p-4 backdrop-blur-md"
            onClick={() => setOpen(false)}
          >
            <motion.div
              layoutId={cardLayoutId}
              onClick={(event) => event.stopPropagation()}
              className="glass-panel relative w-full max-w-xl rounded-3xl border border-cyan-200/35 bg-slate-950/90 p-6 text-slate-100 shadow-[0_30px_90px_-40px_rgba(14,165,233,0.95)]"
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="absolute right-4 top-4 rounded-lg border border-white/15 p-1 text-slate-300 transition-colors duration-[var(--motion-standard)] hover:border-cyan-200/45 hover:text-white"
                aria-label="Close details"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mb-2 text-3xl">{typeIcons[item.record.type] || "📄"}</div>
              <h3 className="text-xl font-semibold text-white">{item.record.title}</h3>
              <p className="mt-1 text-sm text-cyan-300">
                {new Date(item.record.date).toLocaleString()}
              </p>
              {item.record.creator_role ? (
                <p className="mt-1 text-xs text-cyan-100/90">
                  Added by {item.record.creator_role === 'doctor' ? 'doctor' : 'account owner'}
                </p>
              ) : null}

              {item.record.notes ? (
                <p className="mt-4 text-sm leading-relaxed text-slate-200">{item.record.notes}</p>
              ) : (
                <p className="mt-4 text-sm text-slate-300">No additional notes for this event.</p>
              )}

              {item.record.file_url ? (
                <a
                  className="mt-5 inline-flex rounded-xl border border-cyan-200/35 bg-cyan-400/10 px-4 py-2 text-sm text-cyan-100 transition-all duration-[var(--motion-standard)] hover:border-cyan-100/55 hover:bg-cyan-300/20"
                  href={item.record.file_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open attached file
                </a>
              ) : null}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

export const TimelineItem = memo(TimelineItemComponent);
