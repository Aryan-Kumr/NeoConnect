"use client";

import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface SpinnerProps {
  size?: number;
  className?: string;
  label?: string;
}

export function Spinner({ size = 16, className, label }: SpinnerProps) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-text-muted", className)}>
      <Loader2 size={size} className="animate-spin" />
      {label && <span className="text-[12px]">{label}</span>}
    </span>
  );
}

/**
 * Full-screen loading state used by protected route guards while we
 * resolve the current user.
 */
export function PageLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex h-screen items-center justify-center bg-bg">
      <Spinner size={20} label={label} className="text-accent" />
    </div>
  );
}
