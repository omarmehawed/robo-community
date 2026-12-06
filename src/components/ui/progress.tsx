import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utilities";

export interface ProgressProps {
  value: number;
  max?: number;
  label?: string;
  className?: string;
}

export function Progress({ value, max = 100, label, className }: ProgressProps) {
  const clamped = Math.min(max, Math.max(0, value));
  const percent = Math.round((clamped / max) * 100);

  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      {label ? (
        <div className="text-muted-foreground flex items-center justify-between text-xs">
          <span>{label}</span>
          <span className="tabular-nums">{percent}%</span>
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-label={label ?? "Progress"}
        className="bg-surface-secondary h-2 w-full overflow-hidden rounded-full"
      >
        <div
          className="bg-primary h-full rounded-full transition-[width] duration-200"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export interface SpinnerProps {
  size?: "sm" | "md" | "lg";
  label?: string;
  className?: string;
}

export function Spinner({ size = "md", label = "Loading", className }: SpinnerProps) {
  const sizeClass = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-7 w-7" : "h-5 w-5";

  return (
    <span role="status" aria-label={label} className={cn("inline-flex items-center", className)}>
      <Loader2 className={cn("text-primary animate-spin", sizeClass)} aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}
