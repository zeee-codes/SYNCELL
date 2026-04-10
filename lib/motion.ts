import type { Transition, Variants } from "framer-motion";

export const MOTION_DURATION = {
  micro: 0.12,
  standard: 0.24,
  standardMax: 0.3,
  complex: 0.52,
} as const;

export const MOTION_EASE = {
  entry: [0.16, 1, 0.3, 1] as const,
  transition: [0.4, 0, 0.2, 1] as const,
};

export const INTERACTION_SPRING: Transition = {
  type: "spring",
  stiffness: 280,
  damping: 24,
  mass: 0.85,
};

export const fadeSlideUp: Variants = {
  hidden: { opacity: 0, y: 16, filter: "blur(8px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: MOTION_DURATION.standard, ease: MOTION_EASE.entry },
  },
};

export const staggerContainer = (stagger = 0.08, delayChildren = 0): Variants => ({
  hidden: {},
  show: {
    transition: {
      staggerChildren: stagger,
      delayChildren,
    },
  },
});
