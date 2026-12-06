"use client";

import { ScrollArea as RadixScrollArea } from "radix-ui";
import { type ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utilities";

export function ScrollArea({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof RadixScrollArea.Root>) {
  return (
    <RadixScrollArea.Root className={cn("relative overflow-hidden", className)} {...props}>
      <RadixScrollArea.Viewport className="h-full w-full rounded-[inherit]">
        {children}
      </RadixScrollArea.Viewport>
      <RadixScrollArea.Scrollbar
        orientation="vertical"
        className="flex w-2 touch-none p-0.5 select-none"
      >
        <RadixScrollArea.Thumb className="bg-border relative flex-1 rounded-full" />
      </RadixScrollArea.Scrollbar>
      <RadixScrollArea.Corner />
    </RadixScrollArea.Root>
  );
}
