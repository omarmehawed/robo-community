"use client";

import { ChevronDown } from "lucide-react";
import { Accordion as RadixAccordion } from "radix-ui";
import { type ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utilities";

export const Accordion = RadixAccordion.Root;

export function AccordionItem({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof RadixAccordion.Item>) {
  return (
    <RadixAccordion.Item className={cn("border-border-subtle border-b", className)} {...props} />
  );
}

export function AccordionTrigger({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof RadixAccordion.Trigger>) {
  return (
    <RadixAccordion.Header className="flex">
      <RadixAccordion.Trigger
        className={cn(
          "text-foreground hover:text-accent-text flex flex-1 cursor-pointer items-center justify-between gap-3 py-3.5 text-start text-sm font-medium transition-colors [&[data-state=open]>svg]:rotate-180",
          className,
        )}
        {...props}
      >
        {children}
        <ChevronDown
          className="text-muted-foreground h-4 w-4 shrink-0 transition-transform duration-200"
          aria-hidden="true"
        />
      </RadixAccordion.Trigger>
    </RadixAccordion.Header>
  );
}

export function AccordionContent({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof RadixAccordion.Content>) {
  return (
    <RadixAccordion.Content
      className={cn("type-body-sm text-muted-foreground pb-4", className)}
      {...props}
    >
      {children}
    </RadixAccordion.Content>
  );
}
