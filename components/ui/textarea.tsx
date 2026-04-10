import * as React from "react";
import { cn } from "@/lib/utils";

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-xl border border-slate-400/30 bg-slate-950/40 px-3 py-2 text-sm text-slate-50 placeholder:text-slate-300/70 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/40",
        className,
      )}
      {...props}
    />
  );
}

