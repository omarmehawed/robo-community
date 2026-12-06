"use client";

import { Switch as RadixSwitch } from "radix-ui";
import { type ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utilities";

export interface SwitchProps extends ComponentPropsWithoutRef<typeof RadixSwitch.Root> {
  label?: string;
}

export function Switch({ className, label, id, ...props }: SwitchProps) {
  const control = (
    <RadixSwitch.Root
      id={id}
      className={cn(
        "peer bg-border data-[state=checked]:bg-primary inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <RadixSwitch.Thumb className="bg-surface shadow-subtle pointer-events-none block h-5 w-5 rounded-full transition-transform ltr:data-[state=checked]:translate-x-5 rtl:data-[state=checked]:-translate-x-5" />
    </RadixSwitch.Root>
  );

  if (!label) return control;

  return (
    <label
      htmlFor={id}
      className="text-foreground inline-flex cursor-pointer items-center gap-2.5 text-sm"
    >
      {control}
      <span>{label}</span>
    </label>
  );
}
