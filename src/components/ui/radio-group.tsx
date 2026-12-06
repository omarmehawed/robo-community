"use client";

import { RadioGroup as RadixRadioGroup } from "radix-ui";
import { type ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utilities";

export function RadioGroup({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof RadixRadioGroup.Root>) {
  return <RadixRadioGroup.Root className={cn("grid gap-2.5", className)} {...props} />;
}

export interface RadioGroupItemProps extends ComponentPropsWithoutRef<typeof RadixRadioGroup.Item> {
  label?: string;
}

export function RadioGroupItem({ className, label, id, ...props }: RadioGroupItemProps) {
  const item = (
    <RadixRadioGroup.Item
      id={id}
      className={cn(
        "border-input bg-surface data-[state=checked]:border-primary flex h-4.5 w-4.5 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <RadixRadioGroup.Indicator className="bg-primary h-2.5 w-2.5 rounded-full" />
    </RadixRadioGroup.Item>
  );

  if (!label) return item;

  return (
    <label
      htmlFor={id}
      className="text-foreground inline-flex cursor-pointer items-center gap-2 text-sm"
    >
      {item}
      <span>{label}</span>
    </label>
  );
}
