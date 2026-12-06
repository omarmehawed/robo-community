import { type ReactNode } from "react";
import { cn } from "@/lib/utilities";
import { Label } from "./label";

export interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  helpText?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Standardized form field wrapper linking label, help text, and validation feedback.
 */
export function FormField({
  id,
  label,
  required,
  helpText,
  error,
  className,
  children,
}: FormFieldProps) {
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id} required={required ?? false}>
        {label}
      </Label>
      {children}
      {error ? (
        <p id={errorId} role="alert" className="type-caption text-danger font-medium">
          {error}
        </p>
      ) : helpText ? (
        <p id={helpId} className="type-caption text-muted-foreground">
          {helpText}
        </p>
      ) : null}
    </div>
  );
}
