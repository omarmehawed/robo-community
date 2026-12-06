"use client";

import { Input, Label } from "@/components/ui";

export interface PasswordFieldProps {
  id: string;
  name: string;
  label: string;
  placeholder: string;
  autoComplete?: string;
  required?: boolean;
  showLabel: string;
  hideLabel: string;
  hint?: string;
  error?: string;
}

export function PasswordField({
  id,
  name,
  label,
  placeholder,
  autoComplete,
  required = true,
  hint,
  error,
}: PasswordFieldProps) {
  return (
    <div className="flex flex-col gap-1.5 text-start">
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      <Input
        id={id}
        name={name}
        type="password"
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        error={Boolean(error)}
      />
      {hint ? <p className="type-caption text-muted-foreground">{hint}</p> : null}
      {error ? (
        <p role="alert" className="text-danger text-xs font-medium">
          {error}
        </p>
      ) : null}
    </div>
  );
}
