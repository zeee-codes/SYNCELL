"use client";

import { memo } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import type { Profile } from "@/lib/types";

function ProfileCardComponent({ profile }: { profile: Profile }) {
  return (
    <motion.div whileHover={{ y: -3 }} whileTap={{ scale: 0.995 }} transition={{ duration: 0.18 }}>
      <Link
        href={`/profile/${profile.id}`}
        className="block rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md transition hover:border-cyan-300/40"
      >
        <h3 className="text-lg font-semibold text-white">{profile.name}</h3>
        <p className="mt-1 text-sm text-slate-300">{profile.relation}</p>
        <p className="mt-2 text-xs text-slate-400">
          {new Date(profile.created_at).toLocaleDateString()}
        </p>
      </Link>
    </motion.div>
  );
}

export const ProfileCard = memo(ProfileCardComponent);

