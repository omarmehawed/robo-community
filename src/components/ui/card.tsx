import { cva, type VariantProps } from "class-variance-authority";
import { type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utilities";

const cardVariants = cva("rounded-lg border bg-surface text-foreground transition-shadow", {
  variants: {
    variant: {
      standard: "border-border-subtle shadow-card",
      interactive:
        "border-border-subtle shadow-card cursor-pointer hover:border-border hover:shadow-elevated",
      highlighted: "border-accent/40 bg-surface-secondary shadow-card",
      flat: "border-border-subtle shadow-none",
    },
  },
  defaultVariants: {
    variant: "standard",
  },
});

export interface CardProps
  extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof cardVariants> {}

export function Card({ className, variant, ...props }: CardProps) {
  return <div className={cn(cardVariants({ variant }), className)} {...props} />;
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1.5 p-5", className)} {...props} />;
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("type-h3 text-foreground", className)} {...props} />;
}

export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("type-body-sm text-muted-foreground", className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-5 pb-5", className)} {...props} />;
}

export function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "border-border-subtle flex items-center justify-end gap-2 border-t px-5 py-3.5",
        className,
      )}
      {...props}
    />
  );
}

export interface StatCardProps {
  label: string;
  value: string;
  helper?: string;
  icon?: ReactNode;
  className?: string;
}

/**
 * Generic metric/statistics card primitive (no business-specific domain data).
 */
export function StatCard({ label, value, helper, icon, className }: StatCardProps) {
  return (
    <Card className={cn("p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="type-caption text-muted-foreground font-medium">{label}</span>
          <span className="type-h2 text-foreground font-semibold tabular-nums">{value}</span>
        </div>
        {icon ? (
          <span className="bg-surface-secondary text-foreground-secondary flex h-9 w-9 shrink-0 items-center justify-center rounded-md">
            {icon}
          </span>
        ) : null}
      </div>
      {helper ? <p className="type-caption text-muted-foreground mt-2">{helper}</p> : null}
    </Card>
  );
}
