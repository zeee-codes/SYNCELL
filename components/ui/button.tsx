"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group btn-gradient-sheen relative isolate inline-flex items-center justify-center overflow-hidden rounded-xl text-sm font-medium transition-[transform,box-shadow,background-position,filter] duration-[var(--motion-standard)] ease-[var(--ease-in-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 disabled:pointer-events-none disabled:opacity-55 disabled:hover:scale-100 disabled:active:scale-100 hover:scale-[1.03] active:scale-[0.97]",
  {
    variants: {
      variant: {
        default:
          "border border-cyan-200/35 bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 bg-[length:200%_200%] text-white shadow-[0_14px_40px_-18px_rgba(34,211,238,0.9)] hover:bg-[position:100%_50%] hover:shadow-[0_18px_52px_-18px_rgba(34,211,238,0.95)]",
        secondary:
          "border border-white/25 bg-white/10 text-slate-100 shadow-[0_12px_30px_-20px_rgba(15,23,42,0.95)] backdrop-blur-lg hover:border-cyan-200/40 hover:bg-white/16 hover:shadow-[0_18px_40px_-20px_rgba(56,189,248,0.75)]",
        ghost:
          "border border-transparent bg-transparent text-slate-300 shadow-none hover:border-white/20 hover:bg-white/10 hover:text-white",
      },
      size: {
        default: "h-10 px-4 py-2",
        lg: "h-11 px-5 text-[0.95rem]",
        sm: "h-9 rounded-lg px-3",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export function Button({
  className,
  variant,
  size,
  type = "button",
  loading = false,
  onClick,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const [ripples, setRipples] = React.useState<
    Array<{ id: string; x: number; y: number; size: number }>
  >([]);

  const addRipple = (event: React.MouseEvent<HTMLButtonElement>) => {
    const target = event.currentTarget;
    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.1;
    const x = event.clientX - rect.left - size / 2;
    const y = event.clientY - rect.top - size / 2;

    setRipples((prev) => [
      ...prev.slice(-3),
      { id: `${event.timeStamp}-${prev.length}`, x, y, size },
    ]);
  };

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!disabled && !loading) {
      addRipple(event);
    }
    onClick?.(event);
  };

  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      data-loading={loading}
      disabled={disabled || loading}
      onClick={handleClick}
      {...props}
    >
      {loading ? <span className="loading-shimmer" /> : null}
      <span className={cn("relative z-10 inline-flex items-center gap-2 motion-micro", loading && "opacity-0")}>
        {children}
      </span>
      {loading ? (
        <span className="absolute inset-0 z-20 flex items-center justify-center">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" />
        </span>
      ) : null}
      <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
        {ripples.map((ripple) => (
          <span
            key={ripple.id}
            className="button-ripple"
            style={{
              width: ripple.size,
              height: ripple.size,
              left: ripple.x,
              top: ripple.y,
            }}
            onAnimationEnd={() => {
              setRipples((prev) => prev.filter((currentRipple) => currentRipple.id !== ripple.id));
            }}
          />
        ))}
      </span>
    </button>
  );
}
