import { Geist, Geist_Mono, Noto_Sans_Arabic } from "next/font/google";

/**
 * PROVISIONAL FONT CONFIGURATION (Phase 2)
 *
 * Latin: Geist
 * Arabic: Noto Sans Arabic
 * Technical / Monospace: Geist Mono
 *
 * All components consume semantic CSS font variables (`--font-sans`, `--font-mono`),
 * never these loaders directly, so brand typography can be updated centrally here.
 */

export const latinFont = Geist({
  subsets: ["latin"],
  variable: "--font-latin",
  display: "swap",
});

export const arabicFont = Noto_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arabic",
  display: "swap",
});

export const monoFont = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-tech-mono",
  display: "swap",
});

export const fontVariables = `${latinFont.variable} ${arabicFont.variable} ${monoFont.variable}`;
