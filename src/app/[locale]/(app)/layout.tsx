import { type ReactNode } from "react";

interface AuthenticatedAppLayoutProps {
  children: ReactNode;
}

/**
 * Authenticated Application Layout — structurally isolates all authenticated workspaces
 * (Admin Control Center, Member Workspace, Board/Committee Workspaces, Account Security)
 * from the Public Website Header and Footer.
 */
export default function AuthenticatedAppLayout({ children }: AuthenticatedAppLayoutProps) {
  return (
    <main id="main-content" className="bg-surface-secondary min-h-dvh flex-1">
      {children}
    </main>
  );
}
