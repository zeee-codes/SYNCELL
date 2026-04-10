'use client';

import { useMemo } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion";

const heading = "Your medical history. Finally organized.";

const particleConfig = [
  { left: "10%", top: "18%", size: 6, delay: 0.1, duration: 6.2 },
  { left: "22%", top: "36%", size: 8, delay: 0.2, duration: 7.4 },
  { left: "36%", top: "22%", size: 4, delay: 0.3, duration: 6.8 },
  { left: "48%", top: "12%", size: 7, delay: 0.5, duration: 8.2 },
  { left: "60%", top: "30%", size: 5, delay: 0.6, duration: 7.2 },
  { left: "74%", top: "20%", size: 8, delay: 0.4, duration: 6.6 },
  { left: "82%", top: "38%", size: 5, delay: 0.8, duration: 7.8 },
  { left: "16%", top: "64%", size: 7, delay: 0.9, duration: 7.9 },
  { left: "34%", top: "72%", size: 4, delay: 1.1, duration: 6.5 },
  { left: "52%", top: "62%", size: 6, delay: 1.2, duration: 8.4 },
  { left: "66%", top: "76%", size: 4, delay: 0.7, duration: 6.9 },
  { left: "84%", top: "68%", size: 6, delay: 1, duration: 8.1 },
];

const headingContainer = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.018,
      delayChildren: 0.1,
    },
  },
};

const headingLetter = {
  hidden: { opacity: 0, y: 18, filter: "blur(8px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: MOTION_DURATION.standard, ease: MOTION_EASE.entry },
  },
};

export function HeroSection() {
  const letters = useMemo(() => heading.split(""), []);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 280, damping: 24, mass: 0.85 });
  const smoothY = useSpring(pointerY, { stiffness: 280, damping: 24, mass: 0.85 });

  const farLayerX = useTransform(smoothX, (value) => value * 12);
  const farLayerY = useTransform(smoothY, (value) => value * 9);
  const nearLayerX = useTransform(smoothX, (value) => value * 20);
  const nearLayerY = useTransform(smoothY, (value) => value * 14);

  return (
    <section
      className="relative overflow-hidden px-4 pb-20 pt-24 sm:px-6"
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        pointerX.set(x);
        pointerY.set(y);
      }}
      onPointerLeave={() => {
        pointerX.set(0);
        pointerY.set(0);
      }}
    >
      <div className="pointer-events-none absolute inset-0">
        <motion.div style={{ x: farLayerX, y: farLayerY }} className="absolute inset-0">
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: MOTION_DURATION.complex, ease: MOTION_EASE.entry }}
            className="absolute -left-14 top-8 h-80 w-80 rounded-full bg-cyan-400/24 blur-3xl"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: MOTION_DURATION.complex, delay: 0.08, ease: MOTION_EASE.entry }}
            className="absolute right-0 top-0 h-72 w-72 rounded-full bg-blue-500/24 blur-3xl"
          />
        </motion.div>

        <motion.div style={{ x: nearLayerX, y: nearLayerY }} className="absolute inset-0">
          {particleConfig.map((particle, index) => (
            <motion.span
              key={`${particle.left}-${particle.top}-${index}`}
              className="absolute rounded-full bg-cyan-200/70 shadow-[0_0_20px_rgba(103,232,249,0.8)]"
              style={{
                left: particle.left,
                top: particle.top,
                width: particle.size,
                height: particle.size,
              }}
              initial={{ opacity: 0 }}
              animate={{
                opacity: [0, 0.9, 0.2, 0.85],
                y: [0, -12, -6, 0],
                scale: [0.9, 1.15, 0.95, 1],
              }}
              transition={{
                delay: particle.delay,
                duration: particle.duration,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
          ))}
        </motion.div>
      </div>

      <div className="relative mx-auto max-w-5xl text-center">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MOTION_DURATION.standard, ease: MOTION_EASE.entry }}
          className="mb-5 text-sm font-medium uppercase tracking-[0.2em] text-cyan-200/85"
        >
          Medical timeline intelligence
        </motion.p>

        <motion.h1
          variants={headingContainer}
          initial="hidden"
          animate="show"
          className="text-balance text-4xl font-semibold tracking-tight sm:text-6xl"
        >
          {letters.map((letter, index) => (
            <motion.span
              key={`${letter}-${index}`}
              variants={headingLetter}
              className={`animated-gradient-text ${letter === " " ? "inline-block w-[0.32em]" : "inline-block"}`}
            >
              {letter === " " ? "\u00a0" : letter}
            </motion.span>
          ))}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MOTION_DURATION.standard, delay: 0.1, ease: MOTION_EASE.entry }}
          className="mx-auto mt-6 max-w-2xl text-lg text-slate-200/90"
        >
          Upload reports, unlock a flowing timeline, and share instant medical context with doctors in seconds.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MOTION_DURATION.standard, delay: 0.15, ease: MOTION_EASE.entry }}
          className="mt-8 flex justify-center gap-3"
        >
          <Link href="/signup/patient">
            <Button size="lg" className="animate-cta-pulse min-w-40">
              Get Started
            </Button>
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

