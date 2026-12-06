"use client";

import { Label as RadixLabel } from "radix-ui";
import { type ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utilities";

export interface LabelProps extends ComponentPropsWithoutRef<typeof RadixLabel.Root> {
  required?: boolean;
}

export function Label({ className, required, children, ...props }: LabelProps) {
  return (
    <RadixLabel.Root
      className={cn("type-label text-foreground inline-flex items-center gap-1", className)}
      {...props}
    >
      {children}
      {required ? (
        <span className="text-danger" aria-hidden="true">
          *
        </span>
      ) : null}
    </RadixLabel.Root>
  );
}
