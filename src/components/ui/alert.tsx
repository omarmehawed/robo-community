import { cva, type VariantProps } from "class-variance-authority";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { type HTMLAttributes } from "react";
import { cn } from "@/lib/utilities";

const alertVariants = cva("flex items-start gap-3 rounded-lg border p-4 text-start text-sm", {
  variants: {
    variant: {
      info: "border-info-border bg-info-subtle text-foreground",
      success: "border-success-border bg-success-subtle text-foreground",
      warning: "border-warning-border bg-warning-subtle text-foreground",
      danger: "border-danger-border bg-danger-subtle text-foreground",
    },
  },
  defaultVariants: {
    variant: "info",
  },
});

const ALERT_ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: AlertCircle,
} as const;

const ICON_COLOR = {
  info: "text-info",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
} as const;

export interface AlertProps
  extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof alertVariants> {
  title?: string;
}

export function Alert({ className, variant = "info", title, children, ...props }: AlertProps) {
  const safeVariant = variant ?? "info";
  const Icon = ALERT_ICONS[safeVariant];

  return (
    <div
      role={safeVariant === "danger" ? "alert" : "status"}
      className={cn(alertVariants({ variant: safeVariant }), className)}
      {...props}
    >
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", ICON_COLOR[safeVariant])} aria-hidden="true" />
      <div className="flex flex-1 flex-col gap-1">
        {title ? <p className="text-foreground font-semibold">{title}</p> : null}
        <div className="text-foreground-secondary">{children}</div>
      </div>
    </div>
  );
}
