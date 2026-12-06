import type { Metadata, Viewport } from "next";
import { type ReactNode } from "react";
import { fontVariables } from "@/styles/fonts";
import "../globals.css";

export const metadata: Metadata = {
  title: "Design System Showcase | ROBO",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function InternalRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr" className={fontVariables}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
