import Link from "next/link";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";

const HeroSection = dynamic(
  () => import("@/components/HeroSection").then((mod) => mod.HeroSection),
  {
    loading: () => <SectionSkeleton className="h-[420px]" />,
  },
);

const FeatureCards = dynamic(
  () => import("@/components/FeatureCards").then((mod) => mod.FeatureCards),
  {
    loading: () => <SectionSkeleton className="h-[300px]" />,
  },
);

const steps = [
  { title: "Upload", description: "Add reports and prescriptions in seconds." },
  { title: "Organize", description: "Syncell builds your structured medical timeline." },
  { title: "Share", description: "Send a clean link to your doctor when needed." },
];

function SectionSkeleton({ className }: { className: string }) {
  return (
    <section className={`mx-auto max-w-6xl px-4 py-16 sm:px-6 ${className}`}>
      <div className="h-full animate-pulse rounded-2xl border border-white/10 bg-white/5" />
    </section>
  );
}

function HowItWorks() {

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h2 className="mb-8 text-center text-3xl font-semibold text-white">How it works</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {steps.map((step, index) => (
          <article
            key={step.title}
            className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-md transition-transform duration-200 hover:-translate-y-1"
          >
            <p className="text-sm text-cyan-300">Step {index + 1}</p>
            <h3 className="mt-2 text-xl font-semibold text-white">{step.title}</h3>
            <p className="mt-2 text-sm text-slate-300">{step.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function LandingCta() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6">
      <div className="rounded-2xl border border-white/15 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 p-8 text-center backdrop-blur-md">
        <h2 className="text-3xl font-semibold text-white">Start managing your health today</h2>
        <p className="mx-auto mt-2 max-w-2xl text-slate-300">
          Built for families who need clarity and speed in every medical decision.
        </p>
        <div className="mt-6">
          <Link href="/signup">
            <Button size="lg">Get Started</Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <main>
      <HeroSection />
      <FeatureCards />
      <HowItWorks />
      <LandingCta />
    </main>
  );
}
