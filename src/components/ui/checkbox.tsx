"use client";

import { Check } from "lucide-react";
import { Checkbox as RadixCheckbox } from "radix-ui";
import { type ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utilities";

export interface CheckboxProps extends ComponentPropsWithoutRef<typeof RadixCheckbox.Root> {
  label?: string;
}

export function Checkbox({ className, label, id, ...props }: CheckboxProps) {
  const control = (
    <RadixCheckbox.Root
      id={id}
      className={cn(
        "peer border-input bg-surface data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground flex h-4.5 w-4.5 shrink-0 cursor-pointer items-center justify-center rounded-sm border transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <RadixCheckbox.Indicator className="flex items-center justify-center">
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
      </RadixCheckbox.Indicator>
    </RadixCheckbox.Root>
  );

  if (!label) return control;

  return (
    <label
      htmlFor={id}
      className="text-foreground inline-flex cursor-pointer items-center gap-2 text-sm"
    >
      {control}
      <span>{label}</span>
    </label>
  );
}
