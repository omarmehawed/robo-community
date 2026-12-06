"use client";

import { Direction } from "radix-ui";
import { type ReactNode } from "react";
import { ToastProvider, TooltipProvider } from "@/components/ui";
import { type TextDirection } from "@/i18n";

export interface PublicProvidersProps {
  dir: TextDirection;
  children: ReactNode;
}

export function PublicProviders({ dir, children }: PublicProvidersProps) {
  return (
    <Direction.Provider dir={dir}>
      <TooltipProvider delayDuration={200}>
        <ToastProvider>{children}</ToastProvider>
      </TooltipProvider>
    </Direction.Provider>
  );
}
