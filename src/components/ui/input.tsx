"use client";

import { Eye, EyeOff, Search } from "lucide-react";
import { type InputHTMLAttributes, type ReactNode, useState } from "react";
import { cn } from "@/lib/utilities";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  showPasswordLabel?: string;
  hidePasswordLabel?: string;
}

export function Input({
  className,
  type = "text",
  error = false,
  leadingIcon,
  trailingIcon,
  showPasswordLabel = "Show password",
  hidePasswordLabel = "Hide password",
  ...props
}: InputProps) {
  const [passwordVisible, setPasswordVisible] = useState(false);

  const isPassword = type === "password";
  const isSearch = type === "search";
  const resolvedType = isPassword && passwordVisible ? "text" : type;

  const resolvedLeading =
    leadingIcon ?? (isSearch ? <Search className="h-4 w-4" aria-hidden="true" /> : null);

  return (
    <div className="relative flex w-full items-center">
      {resolvedLeading ? (
        <span className="text-muted-foreground pointer-events-none absolute inset-y-0 start-3 flex items-center">
          {resolvedLeading}
        </span>
      ) : null}

      <input
        type={resolvedType}
        aria-invalid={error || undefined}
        className={cn(
          "bg-surface text-foreground placeholder:text-muted-foreground focus-visible:outline-ring disabled:bg-muted read-only:bg-surface-secondary flex h-10 w-full rounded-md border px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:opacity-60",
          error ? "border-danger focus-visible:outline-danger" : "border-input",
          resolvedLeading ? "ps-9" : "",
          isPassword || trailingIcon ? "pe-10" : "",
          className,
        )}
        {...props}
      />

      {isPassword ? (
        <button
          type="button"
          onClick={() => setPasswordVisible((prev) => !prev)}
          aria-label={passwordVisible ? hidePasswordLabel : showPasswordLabel}
          className="text-muted-foreground hover:text-foreground absolute inset-y-0 end-2 my-auto inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm"
        >
          {passwordVisible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      ) : trailingIcon ? (
        <span className="text-muted-foreground pointer-events-none absolute inset-y-0 end-3 flex items-center">
          {trailingIcon}
        </span>
      ) : null}
    </div>
  );
}
