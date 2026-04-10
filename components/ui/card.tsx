import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "glass-panel rounded-3xl border border-white/20 bg-white/[0.09] backdrop-blur-xl shadow-[0_22px_80px_-42px_rgba(15,23,42,0.95)] transition-[transform,box-shadow,border-color] duration-[var(--motion-standard)] ease-[var(--ease-in-out)] hover:-translate-y-1 hover:border-cyan-300/40 hover:shadow-[0_30px_90px_-42px_rgba(56,189,248,0.68)]",
        className,
      )}
      {...props}
    />
  );
}
