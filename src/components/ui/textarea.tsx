import { type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utilities";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export function Textarea({ className, error = false, ...props }: TextareaProps) {
  return (
    <textarea
      aria-invalid={error || undefined}
      className={cn(
        "bg-surface text-foreground placeholder:text-muted-foreground focus-visible:outline-ring disabled:bg-muted read-only:bg-surface-secondary flex min-h-24 w-full rounded-md border px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:opacity-60",
        error ? "border-danger focus-visible:outline-danger" : "border-input",
        className,
      )}
      {...props}
    />
  );
}
