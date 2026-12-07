"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import {
  Button,
  type ButtonProps,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  type DialogSize,
  useToast,
} from "@/components/ui";
import { type Locale } from "@/i18n";

export interface FormDialogRenderHelpers {
  close: () => void;
  onSuccess: (message?: string) => void;
}

export interface FormDialogProps {
  locale: Locale;
  title: string;
  description?: string | undefined;
  size?: DialogSize | undefined;
  triggerLabel: string;
  triggerVariant?: ButtonProps["variant"] | undefined;
  triggerSize?: ButtonProps["size"] | undefined;
  triggerIcon?: ReactNode | null | undefined;
  triggerDisabled?: boolean | undefined;
  successMessage?: string | undefined;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  children: (helpers: FormDialogRenderHelpers) => ReactNode;
}

/**
 * Reusable modal container for Admin creation and action forms.
 * Built on the design system's Radix Dialog primitive with automatic
 * form-state reset on close, toast confirmation, and Next.js router refresh.
 */
export function FormDialog({
  locale,
  title,
  description,
  size = "md",
  triggerLabel,
  triggerVariant = "primary",
  triggerSize = "sm",
  triggerIcon,
  triggerDisabled = false,
  successMessage,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  children,
}: FormDialogProps) {
  const isAr = locale === "ar";
  const router = useRouter();
  const { notify } = useToast();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const [instanceKey, setInstanceKey] = useState(0);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;

  const setOpen = useCallback(
    (nextOpen: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(nextOpen);
      }
      controlledOnOpenChange?.(nextOpen);
      if (nextOpen) {
        setInstanceKey((prev) => prev + 1);
      }
    },
    [controlledOnOpenChange, isControlled],
  );

  const close = useCallback(() => {
    setOpen(false);
  }, [setOpen]);

  const onSuccess = useCallback(
    (overrideMessage?: string) => {
      const msg = overrideMessage ?? successMessage;
      if (msg) {
        notify({ variant: "success", title: msg });
      }
      setOpen(false);
      router.refresh();
    },
    [notify, router, setOpen, successMessage],
  );

  const resolvedIcon =
    triggerIcon === undefined ? <Plus className="h-4 w-4" aria-hidden="true" /> : triggerIcon;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant={triggerVariant}
          size={triggerSize}
          leadingIcon={resolvedIcon ?? undefined}
          disabled={triggerDisabled}
        >
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent size={size} closeLabel={isAr ? "إغلاق النافذة" : "Close dialog"}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {open ? <div key={instanceKey}>{children({ close, onSuccess })}</div> : null}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Triggers `onSuccess` once when a React `useActionState` status transitions to `"success"`.
 * Keeps the dialog open on `"error"` or `"idle"`.
 */
export function useFormDialogSuccess(status: string, onSuccess?: () => void) {
  const handledRef = useRef(false);

  useEffect(() => {
    if (status === "success" && !handledRef.current) {
      handledRef.current = true;
      onSuccess?.();
    } else if (status !== "success") {
      handledRef.current = false;
    }
  }, [status, onSuccess]);
}

export interface FormDialogFooterProps {
  locale: Locale;
  onCancel?: (() => void) | undefined;
  submitLabel: string;
  pendingLabel?: string | undefined;
  pending?: boolean | undefined;
  submitDisabled?: boolean | undefined;
  submitVariant?: ButtonProps["variant"] | undefined;
}

export function FormDialogFooter({
  locale,
  onCancel,
  submitLabel,
  pendingLabel,
  pending = false,
  submitDisabled = false,
  submitVariant = "primary",
}: FormDialogFooterProps) {
  const isAr = locale === "ar";
  return (
    <DialogFooter className="border-border border-t pt-4">
      {onCancel ? (
        <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={pending}>
          {isAr ? "إلغاء" : "Cancel"}
        </Button>
      ) : null}
      <Button
        type="submit"
        variant={submitVariant}
        size="sm"
        loading={pending}
        disabled={pending || submitDisabled}
      >
        {pending && pendingLabel ? pendingLabel : submitLabel}
      </Button>
    </DialogFooter>
  );
}
