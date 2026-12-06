import { type ReactNode } from "react";

interface AuthGroupLayoutProps {
  children: ReactNode;
}

/**
 * Standalone Authentication Layout — structurally isolates `/[locale]/login`,
 * `/[locale]/activate`, `/[locale]/forgot-password`, and `/[locale]/reset-password`
 * from the Public Website Header and Public Website Footer.
 */
export default function AuthGroupLayout({ children }: AuthGroupLayoutProps) {
  return (
    <main id="main-content" className="min-h-dvh flex-1">
      {children}
    </main>
  );
}
