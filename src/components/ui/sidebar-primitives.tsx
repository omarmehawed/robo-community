import { type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utilities";

export function SidebarContainer({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <nav
      className={cn(
        "border-border-subtle bg-surface flex flex-col gap-4 rounded-lg border p-3",
        className,
      )}
      {...props}
    />
  );
}

export interface SidebarGroupProps {
  label: string;
  children: ReactNode;
}

export function SidebarGroup({ label, children }: SidebarGroupProps) {
  return (
    <div className="flex flex-col gap-1">
      <p className="type-overline text-muted-foreground px-2.5 py-1">{label}</p>
      <div className="flex flex-col gap-0.5">{children}</div>
    </div>
  );
}

export interface SidebarItemProps {
  label: string;
  icon?: ReactNode;
  active?: boolean;
  onClick?: () => void;
}

export function SidebarItem({ label, icon, active = false, onClick }: SidebarItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex w-full cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-start text-sm font-medium transition-colors",
        active
          ? "bg-secondary text-secondary-foreground"
          : "text-foreground-secondary hover:bg-muted hover:text-foreground",
      )}
    >
      {icon ? (
        <span className="inline-flex shrink-0" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="truncate">{label}</span>
    </button>
  );
}
