'use client';

import { memo } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import type { Profile } from '@/types/domain';
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion";

function ProfileCardComponent({ profile }: { profile: Profile }) {
  return (
    <motion.div
      whileHover={{ y: -6, scale: 1.01 }}
      whileTap={{ scale: 0.992 }}
      transition={{ duration: MOTION_DURATION.micro, ease: MOTION_EASE.transition }}
      className="will-change-transform"
    >
      <Link
        href={`/profile/${profile.id}`}
        className="glass-panel block rounded-3xl border border-white/20 bg-white/[0.09] p-5 backdrop-blur-xl transition-all duration-[var(--motion-standard)] hover:border-cyan-300/45 hover:shadow-[0_24px_70px_-35px_rgba(34,211,238,0.78)]"
      >
        <h3 className="text-lg font-semibold text-white">{profile.name}</h3>
        <p className="mt-1 text-sm text-slate-300">{profile.relation || 'Patient profile'}</p>
        {profile.dob ? <p className="mt-1 text-xs text-cyan-300">DOB: {profile.dob}</p> : null}
        <p className="mt-2 text-xs text-slate-400">
          {new Date(profile.created_at).toLocaleDateString()}
        </p>
      </Link>
    </motion.div>
  );
}

export const ProfileCard = memo(ProfileCardComponent);

