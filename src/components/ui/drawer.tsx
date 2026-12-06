"use client";

import { X } from "lucide-react";
import { Dialog as RadixDialog } from "radix-ui";
import { type ComponentPropsWithoutRef, type HTMLAttributes } from "react";
import { cn } from "@/lib/utilities";

export const Drawer = RadixDialog.Root;
export const DrawerTrigger = RadixDialog.Trigger;
export const DrawerClose = RadixDialog.Close;

export interface DrawerContentProps extends ComponentPropsWithoutRef<typeof RadixDialog.Content> {
  side?: "end" | "start";
  closeLabel?: string;
}

/**
 * Direction-aware side drawer built on Radix Dialog for accessible focus management.
 * Anchors to `inset-inline-end` (right in LTR, left in RTL) by default.
 */
export function DrawerContent({
  className,
  children,
  side = "end",
  closeLabel = "Close drawer",
  ...props
}: DrawerContentProps) {
  return (
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="bg-foreground/40 fixed inset-0 z-[var(--z-drawer)] backdrop-blur-[1px]" />
      <RadixDialog.Content
        className={cn(
          "border-border-subtle bg-surface-elevated text-foreground shadow-modal fixed inset-y-0 z-[var(--z-drawer)] flex w-[min(24rem,100vw)] flex-col",
          side === "end" ? "end-0 border-s" : "start-0 border-e",
          className,
        )}
        {...props}
      >
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
        <RadixDialog.Close
          aria-label={closeLabel}
          className="text-muted-foreground hover:bg-muted hover:text-foreground absolute end-4 top-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </RadixDialog.Close>
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}

export function DrawerHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mb-5 flex flex-col gap-1 pe-8 text-start", className)} {...props} />;
}

export function DrawerTitle({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof RadixDialog.Title>) {
  return <RadixDialog.Title className={cn("type-h3 text-foreground", className)} {...props} />;
}

export function DrawerDescription({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof RadixDialog.Description>) {
  return (
    <RadixDialog.Description
      className={cn("type-body-sm text-muted-foreground", className)}
      {...props}
    />
  );
}
