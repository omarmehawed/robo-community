import { type HTMLAttributes } from "react";
import { cn } from "@/lib/utilities";

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn("bg-surface-secondary animate-pulse rounded-md", className)}
      {...props}
    />
  );
}
