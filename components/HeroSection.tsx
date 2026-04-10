"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden px-4 pb-20 pt-24 sm:px-6">
      <div className="pointer-events-none absolute inset-0">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="absolute -left-16 top-10 h-72 w-72 rounded-full bg-cyan-500/20 blur-3xl"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, ease: "easeOut", delay: 0.05 }}
          className="absolute right-0 top-0 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl"
        />
      </div>

      <div className="relative mx-auto max-w-5xl text-center">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="text-balance text-4xl font-semibold tracking-tight text-white sm:text-6xl"
        >
          Your medical history. Finally organized.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05 }}
          className="mx-auto mt-5 max-w-2xl text-lg text-slate-300"
        >
          Upload reports, get a clean timeline, and share with doctors in seconds.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="mt-8 flex justify-center gap-3"
        >
          <Link href="/signup">
            <Button size="lg">Get Started</Button>
          </Link>
          <a href="#features">
            <Button size="lg" variant="secondary">
              View Demo
            </Button>
          </a>
        </motion.div>
      </div>
    </section>
  );
}

