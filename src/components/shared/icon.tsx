import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utilities";

export interface IconProps {
  icon: LucideIcon;
  size?: "xs" | "sm" | "md" | "lg";
  label?: string;
  flipInRtl?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  xs: "h-3.5 w-3.5",
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-6 w-6",
} as const;

/**
 * Standardized Lucide icon wrapper enforcing consistent stroke weight, sizing,
 * accessibility labeling, and optional RTL directional mirroring.
 */
export function Icon({
  icon: LucideComponent,
  size = "sm",
  label,
  flipInRtl = false,
  className,
}: IconProps) {
  return (
    <LucideComponent
      aria-label={label}
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
      className={cn("shrink-0", SIZE_CLASSES[size], flipInRtl && "rtl:rotate-180", className)}
    />
  );
}
