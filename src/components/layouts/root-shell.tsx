import { type ReactNode } from "react";
import { Container } from "./container";

export interface RootShellProps {
  children: ReactNode;
}

export function RootShell({ children }: RootShellProps) {
  return (
    <div className="bg-background text-foreground min-h-dvh">
      <Container size="page" className="py-12">
        <main className="flex flex-col">{children}</main>
      </Container>
    </div>
  );
}
