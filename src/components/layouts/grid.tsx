import { cva, type VariantProps } from "class-variance-authority";
import { type HTMLAttributes } from "react";
import { cn } from "@/lib/utilities";

const gridVariants = cva("grid [&>*]:min-w-0", {
  variants: {
    cols: {
      1: "grid-cols-1",
      2: "grid-cols-1 md:grid-cols-2",
      3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
      4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
      "sidebar-main": "grid-cols-1 lg:grid-cols-[16rem_minmax(0,1fr)]",
      "detail-aside": "grid-cols-1 lg:grid-cols-[minmax(0,1fr)_20rem]",
    },
    gap: {
      tight: "gap-2",
      small: "gap-3",
      medium: "gap-4",
      large: "gap-6",
      section: "gap-8",
    },
  },
  defaultVariants: {
    cols: 1,
    gap: "medium",
  },
});

export interface GridProps
  extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof gridVariants> {}

export function Grid({ className, cols, gap, ...props }: GridProps) {
  return <div className={cn(gridVariants({ cols, gap }), className)} {...props} />;
}

const stackVariants = cva("flex", {
  variants: {
    direction: {
      vertical: "flex-col",
      horizontal: "flex-row flex-wrap",
    },
    gap: {
      tight: "gap-1",
      small: "gap-2",
      medium: "gap-4",
      large: "gap-6",
      section: "gap-10",
    },
    align: {
      start: "items-start",
      center: "items-center",
      end: "items-end",
      stretch: "items-stretch",
    },
    justify: {
      start: "justify-start",
      between: "justify-between",
      center: "justify-center",
      end: "justify-end",
    },
  },
  defaultVariants: {
    direction: "vertical",
    gap: "medium",
    align: "stretch",
    justify: "start",
  },
});

export interface StackProps
  extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof stackVariants> {}

export function Stack({ className, direction, gap, align, justify, ...props }: StackProps) {
  return (
    <div className={cn(stackVariants({ direction, gap, align, justify }), className)} {...props} />
  );
}
