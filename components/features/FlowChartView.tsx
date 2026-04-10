'use client';

import { memo, useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { TimelineItem } from '@/types/domain';
import { Button } from "@/components/ui/button";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion";

const FLOW_CHUNK_SIZE = 24;

function FlowChartViewComponent({ items }: { items: TimelineItem[] }) {
  const [visibleCount, setVisibleCount] = useState(FLOW_CHUNK_SIZE);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const visibleItems = useMemo(() => items.slice(0, visibleCount), [items, visibleCount]);

  const isConnected = (index: number) =>
    activeIndex === null ||
    index === activeIndex ||
    index === activeIndex - 1 ||
    index === activeIndex + 1;

  if (!items.length) {
    return (
      <div className="glass-panel rounded-3xl border border-white/20 bg-white/[0.08] p-6 text-sm text-slate-300">
        No events yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setZoom((prev) => Math.min(1.45, Number((prev + 0.1).toFixed(2))))}
        >
          Zoom in
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setZoom((prev) => Math.max(0.85, Number((prev - 0.1).toFixed(2))))}
        >
          Zoom out
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setZoom(1)}>
          Reset
        </Button>
      </div>

      <div className="glass-panel relative overflow-hidden rounded-3xl border border-white/20 bg-white/[0.08] p-4">
        <motion.div
          drag
          dragElastic={0.12}
          dragConstraints={{ left: -240, right: 240, top: -180, bottom: 180 }}
          style={{ scale: zoom }}
          transition={{ duration: MOTION_DURATION.standard, ease: MOTION_EASE.transition }}
          className="space-y-5 will-change-transform"
        >
          {visibleItems.map((item, index) => (
            <motion.div
              key={item.record.id}
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: MOTION_DURATION.standard, delay: index * 0.03, ease: MOTION_EASE.entry }}
              onHoverStart={() => setActiveIndex(index)}
              onHoverEnd={() => setActiveIndex(null)}
              className="relative"
            >
              {index !== visibleItems.length - 1 ? (
                <motion.div
                  initial={{ scaleY: 0, opacity: 0.4 }}
                  animate={{ scaleY: 1, opacity: isConnected(index) ? 0.95 : 0.3 }}
                  transition={{ duration: MOTION_DURATION.complex, delay: index * 0.03, ease: MOTION_EASE.entry }}
                  className={`absolute left-6 top-12 h-12 w-px origin-top ${
                    isConnected(index) ? "bg-cyan-300/70" : "bg-cyan-400/30"
                  }`}
                />
              ) : null}

              <motion.div
                whileHover={{ y: -4, scale: 1.01 }}
                whileTap={{ scale: 0.995 }}
                className="flex items-start gap-4"
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border text-lg transition-all duration-[var(--motion-standard)] ${
                    isConnected(index)
                      ? "border-cyan-200/65 bg-cyan-300/20 text-cyan-100 shadow-[0_0_24px_rgba(103,232,249,0.5)]"
                      : "border-cyan-300/35 bg-cyan-400/16 text-cyan-200"
                  }`}
                >
                  {index + 1}
                </div>
                <div
                  className={`glass-panel flex-1 rounded-3xl border bg-white/[0.08] p-4 backdrop-blur-xl transition-all duration-[var(--motion-standard)] ${
                    isConnected(index)
                      ? "border-cyan-200/45 shadow-[0_20px_60px_-35px_rgba(103,232,249,0.8)]"
                      : "border-white/20"
                  }`}
                >
                  <p className="text-sm text-cyan-300">{new Date(item.record.date).toLocaleDateString()}</p>
                  <h3 className="mt-1 text-base font-semibold text-white">{item.record.title}</h3>
                  {item.record.notes ? (
                    <p className="mt-2 text-sm text-slate-300">{item.record.notes}</p>
                  ) : null}
                </div>
              </motion.div>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {visibleCount < items.length ? (
        <div className="pt-1">
          <Button variant="secondary" onClick={() => setVisibleCount((prev) => prev + FLOW_CHUNK_SIZE)}>
            Load more events
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export const FlowChartView = memo(FlowChartViewComponent);
