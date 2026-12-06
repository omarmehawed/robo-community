import Link, { type LinkProps } from "next/link";
import { type ReactNode } from "react";
import { cn } from "@/lib/utilities";

export interface NavLinkProps extends LinkProps {
  active?: boolean;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function NavLink({ active = false, icon, className, children, ...props }: NavLinkProps) {
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-secondary text-secondary-foreground"
          : "text-foreground-secondary hover:bg-muted hover:text-foreground",
        className,
      )}
      {...props}
    >
      {icon ? (
        <span className="inline-flex shrink-0" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span>{children}</span>
    </Link>
  );
}
