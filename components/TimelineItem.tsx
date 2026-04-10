"use client";

import { memo } from "react";
import { motion } from "framer-motion";
import type { TimelineItem as TimelineItemType } from "@/lib/types";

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
  return (
    <motion.div
      initial={false}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.995 }}
      transition={{ duration: 0.18 }}
      className="relative rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md"
    >
      <div className="mb-2 text-2xl">{typeIcons[item.record.type] || "📄"}</div>
      <h3 className="text-base font-semibold text-white">{item.record.title}</h3>
      <p className="mt-1 text-sm text-slate-300">
        {new Date(item.record.date).toLocaleDateString()}
      </p>
      {item.record.notes ? (
        <p className="mt-3 text-sm leading-relaxed text-slate-200">{item.record.notes}</p>
      ) : null}
      {item.record.file_url ? (
        <a
          className="mt-3 inline-block text-sm text-cyan-300 hover:text-cyan-200"
          href={item.record.file_url}
          target="_blank"
          rel="noreferrer"
        >
          View file
        </a>
      ) : null}
    </motion.div>
  );
}

export const TimelineItem = memo(TimelineItemComponent);

