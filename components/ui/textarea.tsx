import * as React from "react";
import { cn } from "@/lib/utils";

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-xl border border-slate-400/30 bg-slate-950/45 px-3 py-2 text-sm text-slate-50 placeholder:text-slate-300/70 outline-none backdrop-blur-md transition-[border-color,box-shadow,transform] duration-[var(--motion-standard)] ease-[var(--ease-in-out)] hover:border-cyan-300/45 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/45",
        className,
      )}
      {...props}
    />
  );
}

