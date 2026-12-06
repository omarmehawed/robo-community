"use client";

import { Avatar as RadixAvatar } from "radix-ui";
import { cn } from "@/lib/utilities";

export interface AvatarProps {
  src?: string;
  alt: string;
  fallback: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function Avatar({ src, alt, fallback, size = "md", className }: AvatarProps) {
  const sizeClass =
    size === "sm" ? "h-8 w-8 text-xs" : size === "lg" ? "h-12 w-12 text-base" : "h-10 w-10 text-sm";

  return (
    <RadixAvatar.Root
      className={cn(
        "border-border-subtle bg-surface-secondary text-foreground-secondary inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border font-medium select-none",
        sizeClass,
        className,
      )}
    >
      {src ? (
        <RadixAvatar.Image src={src} alt={alt} className="h-full w-full object-cover" />
      ) : null}
      <RadixAvatar.Fallback delayMs={150}>{fallback}</RadixAvatar.Fallback>
    </RadixAvatar.Root>
  );
}
