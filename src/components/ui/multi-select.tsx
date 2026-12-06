"use client";

import { Check, ChevronsUpDown, X } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { cn } from "@/lib/utilities";

export interface MultiSelectOption {
  value: string;
  label: string;
}

export interface MultiSelectProps {
  options: readonly MultiSelectOption[];
  values: readonly string[];
  onValuesChange: (values: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function MultiSelect({
  options,
  values,
  onValuesChange,
  placeholder = "Select options...",
  disabled = false,
  className,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);

  const toggle = (val: string) => {
    if (values.includes(val)) {
      onValuesChange(values.filter((v) => v !== val));
    } else {
      onValuesChange([...values, val]);
    }
  };

  const selectedOptions = options.filter((opt) => values.includes(opt.value));

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-expanded={open}
          aria-disabled={disabled || undefined}
          onKeyDown={(e) => {
            if (!disabled && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              setOpen((prev) => !prev);
            }
          }}
          className={cn(
            "border-input bg-surface flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-1.5 text-sm",
            disabled && "pointer-events-none opacity-50",
            className,
          )}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {selectedOptions.length === 0 ? (
              <span className="text-muted-foreground">{placeholder}</span>
            ) : (
              selectedOptions.map((opt) => (
                <span
                  key={opt.value}
                  className="bg-secondary text-secondary-foreground inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-medium"
                >
                  {opt.label}
                  <button
                    type="button"
                    aria-label={`Remove ${opt.label}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggle(opt.value);
                    }}
                    className="hover:text-danger cursor-pointer rounded-full"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              ))
            )}
          </div>
          <ChevronsUpDown className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden="true" />
        </div>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          className="border-border-subtle bg-surface-elevated shadow-elevated z-[var(--z-dropdown)] w-[var(--radix-popover-trigger-width)] rounded-md border p-1"
        >
          <ul role="listbox" aria-multiselectable="true" className="max-h-56 overflow-y-auto">
            {options.map((opt) => {
              const checked = values.includes(opt.value);
              return (
                <li key={opt.value} role="option" aria-selected={checked}>
                  <button
                    type="button"
                    onClick={() => toggle(opt.value)}
                    className="hover:bg-muted flex w-full cursor-pointer items-center justify-between rounded-sm px-2.5 py-1.5 text-start text-sm"
                  >
                    <span>{opt.label}</span>
                    {checked ? <Check className="text-primary h-4 w-4" aria-hidden="true" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
