"use client";

import { X } from "lucide-react";
import { Dialog as RadixDialog } from "radix-ui";
import { type ComponentPropsWithoutRef, type HTMLAttributes } from "react";
import { cn } from "@/lib/utilities";

export const Dialog = RadixDialog.Root;
export const DialogTrigger = RadixDialog.Trigger;
export const DialogClose = RadixDialog.Close;

export function DialogOverlay({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof RadixDialog.Overlay>) {
  return (
    <RadixDialog.Overlay
      className={cn(
        "bg-foreground/40 fixed inset-0 z-[var(--z-modal)] backdrop-blur-[1px]",
        className,
      )}
      {...props}
    />
  );
}

export type DialogSize = "sm" | "md" | "lg" | "xl" | "2xl";

const DIALOG_SIZE_CLASSES: Record<DialogSize, string> = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-xl",
  xl: "max-w-2xl",
  "2xl": "max-w-3xl",
};

export interface DialogContentProps extends ComponentPropsWithoutRef<typeof RadixDialog.Content> {
  closeLabel?: string;
  size?: DialogSize;
}

export function DialogContent({
  className,
  children,
  closeLabel = "Close dialog",
  size = "md",
  ...props
}: DialogContentProps) {
  return (
    <RadixDialog.Portal>
      <DialogOverlay />
      <RadixDialog.Content
        className={cn(
          "border-border-subtle bg-surface-elevated text-foreground shadow-modal fixed top-1/2 left-1/2 z-[var(--z-modal)] flex max-h-[88dvh] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border",
          DIALOG_SIZE_CLASSES[size],
          className,
        )}
        {...props}
      >
        <div className="overflow-y-auto p-6">{children}</div>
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

export function DialogHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mb-4 flex flex-col gap-1.5 pe-8 text-start", className)} {...props} />;
}

export function DialogTitle({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof RadixDialog.Title>) {
  return <RadixDialog.Title className={cn("type-h3 text-foreground", className)} {...props} />;
}

export function DialogDescription({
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

export function DialogFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
      {...props}
    />
  );
}
