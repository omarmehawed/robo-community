import { Check } from "lucide-react";
import { cn } from "@/lib/utilities";

export interface StepItem {
  id: string;
  label: string;
  status: "completed" | "current" | "upcoming";
}

export interface StepperProps {
  steps: readonly StepItem[];
  className?: string;
}

export function Stepper({ steps, className }: StepperProps) {
  return (
    <ol className={cn("flex flex-wrap items-center gap-3", className)}>
      {steps.map((step, idx) => (
        <li key={step.id} className="inline-flex items-center gap-2">
          <span
            aria-current={step.status === "current" ? "step" : undefined}
            className={cn(
              "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums",
              step.status === "completed" && "border-primary bg-primary text-primary-foreground",
              step.status === "current" &&
                "border-brand-accent bg-surface-accent text-brand-primary",
              step.status === "upcoming" && "border-border bg-surface text-muted-foreground",
            )}
          >
            {step.status === "completed" ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              idx + 1
            )}
          </span>
          <span
            className={cn(
              "text-sm",
              step.status === "current" ? "text-foreground font-semibold" : "text-muted-foreground",
            )}
          >
            {step.label}
          </span>
        </li>
      ))}
    </ol>
  );
}
