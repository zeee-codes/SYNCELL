'use client';

import { memo } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { FileUp, GitBranch, Share2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion";

const features = [
  {
    title: "Timeline view",
    description: "See every medical event in a clean chronological timeline.",
    icon: GitBranch,
  },
  {
    title: "Upload system",
    description: "Drag and drop reports, prescriptions, and lab files instantly.",
    icon: FileUp,
  },
  {
    title: "Share with doctor",
    description: "Generate a clean read-only timeline for consultations.",
    icon: Share2,
  },
];

function FeatureCardsComponent() {
  return (
    <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <motion.h2
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: MOTION_DURATION.standard, ease: MOTION_EASE.entry }}
        className="mb-8 text-center text-3xl font-semibold text-white"
      >
        Built for clarity
      </motion.h2>

      <div className="grid gap-4 md:grid-cols-3">
        {features.map((feature, index) => (
          <InteractiveFeatureCard key={feature.title} feature={feature} index={index} />
        ))}
      </div>
    </section>
  );
}

function InteractiveFeatureCard({
  feature,
  index,
}: {
  feature: (typeof features)[number];
  index: number;
}) {
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const smoothRotateX = useSpring(rotateX, { stiffness: 240, damping: 22, mass: 0.7 });
  const smoothRotateY = useSpring(rotateY, { stiffness: 240, damping: 22, mass: 0.7 });

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.35 }}
      transition={{ duration: MOTION_DURATION.standardMax, delay: index * 0.08, ease: MOTION_EASE.entry }}
      style={{ rotateX: smoothRotateX, rotateY: smoothRotateY, transformPerspective: 1000 }}
      whileHover={{ y: -10, scale: 1.012 }}
      whileTap={{ scale: 0.992 }}
      className="h-full will-change-transform"
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        rotateX.set((0.5 - y) * 10);
        rotateY.set((x - 0.5) * 10);
      }}
      onPointerLeave={() => {
        rotateX.set(0);
        rotateY.set(0);
      }}
    >
      <Card className="h-full p-6">
        <feature.icon className="h-6 w-6 text-cyan-300" />
        <h3 className="mt-4 text-lg font-medium text-white">{feature.title}</h3>
        <p className="mt-2 text-sm text-slate-300">{feature.description}</p>
      </Card>
    </motion.div>
  );
}

export const FeatureCards = memo(FeatureCardsComponent);
