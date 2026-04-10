import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-xl border border-slate-400/30 bg-slate-950/40 px-3 text-sm text-slate-50 placeholder:text-slate-300/70 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/40",
        className,
      )}
      {...props}
    />
  );
}

