"use client";

import { memo } from "react";
import { motion } from "framer-motion";
import { FileUp, GitBranch, Share2 } from "lucide-react";
import { Card } from "@/components/ui/card";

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
      <h2 className="mb-8 text-center text-3xl font-semibold text-white">Built for clarity</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {features.map((feature, index) => (
          <motion.div
            key={feature.title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.995 }}
          >
            <Card className="h-full p-6">
              <feature.icon className="h-6 w-6 text-cyan-300" />
              <h3 className="mt-4 text-lg font-medium text-white">{feature.title}</h3>
              <p className="mt-2 text-sm text-slate-300">{feature.description}</p>
            </Card>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

export const FeatureCards = memo(FeatureCardsComponent);

