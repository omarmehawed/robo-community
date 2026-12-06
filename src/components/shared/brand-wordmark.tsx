import { cn } from "@/lib/utilities";

export interface BrandWordmarkProps {
  showPlatformLabel?: boolean;
  inverse?: boolean;
  className?: string;
}

/**
 * Provisional text-based ROBO wordmark styled with the official ROBO brand palette
 * (Deep Navy + ROBO Cyan on light surfaces; White + ROBO Cyan on dark surfaces).
 */
export function BrandWordmark({
  showPlatformLabel = false,
  inverse = false,
  className,
}: BrandWordmarkProps) {
  return (
    <span className={cn("inline-flex items-center gap-2 select-none", className)}>
      <span
        aria-hidden="true"
        className="bg-brand-accent h-2.5 w-2.5 rounded-full shadow-[0_0_0_3px_rgb(8_191_229_/_0.2)]"
      />
      <span
        className={cn(
          "font-mono text-lg font-bold tracking-wider",
          inverse ? "text-text-inverse" : "text-brand-primary",
        )}
      >
        ROBO
      </span>
      {showPlatformLabel ? (
        <span
          className={cn(
            "type-caption font-medium",
            inverse ? "text-brand-accent" : "text-brand-secondary",
          )}
        >
          Ecosystem
        </span>
      ) : null}
    </span>
  );
}
