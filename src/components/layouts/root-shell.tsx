import { type ReactNode } from "react";

export interface RootShellProps {
  children: ReactNode;
}

/**
 * Minimal neutral page shell for Phase 1.
 * Uses logical spacing classes (`ps-`, `pe-`, `mx-auto`) to remain RTL/LTR safe.
 */
export function RootShell({ children }: RootShellProps) {
  return (
    <div className="bg-background text-foreground min-h-dvh">
      <main className="mx-auto flex w-full max-w-4xl flex-col px-6 py-12">{children}</main>
    </div>
  );
}
