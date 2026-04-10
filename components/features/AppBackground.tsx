"use client";

import { useEffect } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring } from "framer-motion";
import { MOTION_EASE } from "@/lib/motion";

const glowBlobs = [
  { id: "cyan", size: 360, left: "-8%", top: "8%", color: "rgba(34, 211, 238, 0.38)", duration: 18 },
  { id: "blue", size: 320, left: "68%", top: "-6%", color: "rgba(59, 130, 246, 0.32)", duration: 20 },
  { id: "violet", size: 300, left: "32%", top: "62%", color: "rgba(167, 139, 250, 0.24)", duration: 24 },
];

export function AppBackground() {
  const pointerX = useMotionValue(50);
  const pointerY = useMotionValue(50);
  const smoothPointerX = useSpring(pointerX, { stiffness: 90, damping: 20, mass: 0.7 });
  const smoothPointerY = useSpring(pointerY, { stiffness: 90, damping: 20, mass: 0.7 });

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const width = window.innerWidth || 1;
      const height = window.innerHeight || 1;
      pointerX.set((event.clientX / width) * 100);
      pointerY.set((event.clientY / height) * 100);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, [pointerX, pointerY]);

  const reactiveGlow = useMotionTemplate`radial-gradient(
    560px circle at ${smoothPointerX}% ${smoothPointerY}%,
    rgba(56, 189, 248, 0.18),
    transparent 62%
  )`;

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <motion.div
        className="absolute inset-0 bg-[length:200%_200%]"
        animate={{ backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
        transition={{ duration: 36, repeat: Infinity, ease: "linear" }}
        style={{
          backgroundImage:
            "linear-gradient(120deg, rgba(6, 182, 212, 0.12) 0%, rgba(14, 116, 144, 0.08) 24%, rgba(2, 6, 23, 0.92) 54%, rgba(30, 64, 175, 0.12) 100%)",
        }}
      />

      <motion.div className="absolute inset-0" style={{ background: reactiveGlow }} />
      <div className="noise-overlay absolute inset-0" />

      {glowBlobs.map((blob) => (
        <motion.div
          key={blob.id}
          className="absolute rounded-full blur-3xl"
          style={{
            width: blob.size,
            height: blob.size,
            left: blob.left,
            top: blob.top,
            background: blob.color,
            opacity: 0.32,
          }}
          animate={{
            x: [-14, 14, -8],
            y: [-10, 8, -6],
            scale: [1, 1.08, 0.96, 1],
          }}
          transition={{
            duration: blob.duration,
            repeat: Infinity,
            repeatType: "mirror",
            ease: MOTION_EASE.transition,
          }}
        />
      ))}
    </div>
  );
}
