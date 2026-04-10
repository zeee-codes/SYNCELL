"use client";

import { memo, useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { TimelineItem } from "@/lib/types";
import { Button } from "@/components/ui/button";

const FLOW_CHUNK_SIZE = 24;

function FlowChartViewComponent({ items }: { items: TimelineItem[] }) {
  const [visibleCount, setVisibleCount] = useState(FLOW_CHUNK_SIZE);
  const visibleItems = useMemo(() => items.slice(0, visibleCount), [items, visibleCount]);

  if (!items.length) {
    return (
      <div className="rounded-2xl border border-white/15 bg-white/10 p-6 text-sm text-slate-300">
        No events yet.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {visibleItems.map((item, index) => (
        <motion.div
          key={item.record.id}
          initial={false}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.995 }}
          transition={{ duration: 0.18 }}
          className="relative"
        >
          {index !== visibleItems.length - 1 ? (
            <div className="absolute left-6 top-12 h-10 w-px bg-cyan-400/40" />
          ) : null}
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-cyan-300/40 bg-cyan-400/20 text-lg">
              {index + 1}
            </div>
            <div className="flex-1 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-sm text-cyan-300">{new Date(item.record.date).toLocaleDateString()}</p>
              <h3 className="mt-1 text-base font-semibold text-white">{item.record.title}</h3>
              {item.record.notes ? (
                <p className="mt-2 text-sm text-slate-300">{item.record.notes}</p>
              ) : null}
            </div>
          </div>
        </motion.div>
      ))}
      {visibleCount < items.length ? (
        <div className="pt-2">
          <Button variant="secondary" onClick={() => setVisibleCount((prev) => prev + FLOW_CHUNK_SIZE)}>
            Load more events
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export const FlowChartView = memo(FlowChartViewComponent);

