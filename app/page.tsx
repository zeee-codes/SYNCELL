'use client';

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, useScroll, useTransform } from "framer-motion";
import { Button } from "@/components/ui/button";
import { getCurrentUserRole } from "@/services/authService";
import { MOTION_DURATION, MOTION_EASE, fadeSlideUp, staggerContainer } from "@/lib/motion";

const HeroSection = dynamic(
  () => import('@/components/features/HeroSection').then((mod) => mod.HeroSection),
  {
    loading: () => <SectionSkeleton className="h-[420px]" />,
  },
);

const FeatureCards = dynamic(
  () => import('@/components/features/FeatureCards').then((mod) => mod.FeatureCards),
  {
    loading: () => <SectionSkeleton className="h-[300px]" />,
  },
);

const steps = [
  { title: "Upload", description: "Drop reports and prescriptions in seconds with tactile drag feedback." },
  { title: "Organize", description: "Syncell transforms records into an animated, chronological health story." },
  { title: "Share", description: "Send a polished, doctor-friendly timeline link whenever care decisions need speed." },
];

function SectionSkeleton({ className }: { className: string }) {
  return (
    <section className={`mx-auto max-w-6xl px-4 py-16 sm:px-6 ${className}`}>
      <div className="h-full animate-pulse rounded-3xl border border-white/15 bg-white/[0.08]" />
    </section>
  );
}

function HowItWorks() {
  return (
    <motion.section
      variants={staggerContainer(0.08, 0.06)}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.25 }}
      className="mx-auto max-w-6xl px-4 py-16 sm:px-6"
    >
      <motion.h2 variants={fadeSlideUp} className="mb-8 text-center text-3xl font-semibold text-white">
        How it works
      </motion.h2>
      <div className="grid gap-4 md:grid-cols-3">
        {steps.map((step, index) => (
          <motion.article
            key={step.title}
            variants={fadeSlideUp}
            whileHover={{ y: -8, scale: 1.01 }}
            transition={{ duration: MOTION_DURATION.standard, ease: MOTION_EASE.transition }}
            className="glass-panel rounded-3xl border border-white/20 bg-white/[0.09] p-6 backdrop-blur-xl will-change-transform"
          >
            <p className="text-sm text-cyan-300">Step {index + 1}</p>
            <h3 className="mt-2 text-xl font-semibold text-white">{step.title}</h3>
            <p className="mt-2 text-sm text-slate-300">{step.description}</p>
          </motion.article>
        ))}
      </div>
    </motion.section>
  );
}

function LandingCta() {
  const { scrollYProgress } = useScroll();
  const ctaScale = useTransform(scrollYProgress, [0, 1], [1, 1.03]);

  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6">
      <motion.div
        style={{ scale: ctaScale }}
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: MOTION_DURATION.standardMax, ease: MOTION_EASE.entry }}
        className="glass-panel rounded-3xl border border-cyan-300/35 bg-gradient-to-r from-cyan-500/18 via-blue-500/14 to-violet-500/18 p-8 text-center shadow-[0_25px_95px_-48px_rgba(34,211,238,0.9)] backdrop-blur-xl"
      >
        <h2 className="text-3xl font-semibold text-white">Start managing your health today</h2>
        <p className="mx-auto mt-2 max-w-2xl text-slate-200">
          Built for families who need clarity, confidence, and velocity in every medical decision.
        </p>
        <div className="mt-6">
          <Link href="/signup">
            <Button size="lg" className="min-w-44">
              Get Started
            </Button>
          </Link>
        </div>
      </motion.div>
    </section>
  );
}

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const redirectIfAuthenticated = async () => {
      try {
        const role = await getCurrentUserRole();
        if (role === "doctor") {
          router.replace("/doctor/dashboard");
          return;
        }
        if (role === "lab") {
          router.replace("/lab");
          return;
        }
        if (role === "user" || role === "patient") {
          router.replace("/dashboard");
        }
      } catch {
        // Keep public landing view when no active authenticated session exists.
      }
    };

    void redirectIfAuthenticated();
  }, [router]);

  return (
    <main>
      <HeroSection />
      <FeatureCards />
      <HowItWorks />
      <LandingCta />
    </main>
  );
}
