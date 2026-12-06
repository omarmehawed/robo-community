import { Geist, Noto_Sans_Arabic } from "next/font/google";

/**
 * PROVISIONAL FONT CONFIGURATION (Phase 1)
 *
 * These fonts provide temporary Latin + Arabic coverage until the approved
 * ROBO brand typography is introduced in Phase 2.
 *
 * Components must reference the semantic CSS font variables (`--font-sans`),
 * never these font loaders directly, so Phase 2 can swap typography in this
 * single file without modifying individual components.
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

export const fontVariables = `${latinFont.variable} ${arabicFont.variable}`;
