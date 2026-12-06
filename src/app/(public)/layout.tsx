import { type ReactNode } from "react";
import { RootShell } from "@/components/layouts/root-shell";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <RootShell>{children}</RootShell>;
}
