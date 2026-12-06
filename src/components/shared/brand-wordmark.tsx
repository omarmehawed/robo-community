import { cn } from "@/lib/utilities";

export interface BrandWordmarkProps {
  showPlatformLabel?: boolean;
  className?: string;
}

/**
 * Provisional text-based ROBO wordmark used across UI components until
 * SVG and transparent PNG logo variants are supplied and approved.
 */
export function BrandWordmark({ showPlatformLabel = false, className }: BrandWordmarkProps) {
  return (
    <span className={cn("inline-flex items-baseline gap-1.5 select-none", className)}>
      <span className="text-primary font-mono text-lg font-bold tracking-wider">ROBO</span>
      {showPlatformLabel ? (
        <span className="type-caption text-muted-foreground font-medium">Ecosystem</span>
      ) : null}
    </span>
  );
}
