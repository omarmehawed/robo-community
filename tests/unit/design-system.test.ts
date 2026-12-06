import { describe, expect, it } from "vitest";
import {
  OFFICIAL_ROBO_PALETTE,
  SUPPORTING_UI_TOKENS,
  TYPOGRAPHY_SCALE,
} from "@/config/design-system";
import { cn } from "@/lib/utilities";

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("Official ROBO Brand Palette & WCAG 2.2 AA Contrast", () => {
  it("merges Tailwind classes cleanly with cn()", () => {
    expect(cn("px-2 py-2", "px-4", false && "hidden")).toBe("py-2 px-4");
  });

  it("contains all 6 mandatory official ROBO hex codes verbatim", () => {
    expect(OFFICIAL_ROBO_PALETTE).toHaveLength(6);
    const hexes = OFFICIAL_ROBO_PALETTE.map((c) => c.hex);
    expect(hexes).toEqual([
      "#09264A", // Deep Navy
      "#08BFE5", // ROBO Cyan
      "#FFFFFF", // White
      "#F3F7FA", // Light Surface
      "#173B5D", // Secondary Navy
      "#DDF7FC", // Cyan Tint
    ]);
  });

  it("meets WCAG 2.2 AA contrast (>= 4.5:1) across all approved text and surface pairings", () => {
    const deepNavy = "#09264A";
    const roboCyan = "#08BFE5";
    const white = "#FFFFFF";
    const lightSurface = "#F3F7FA";
    const secondaryNavy = "#173B5D";
    const cyanTint = "#DDF7FC";

    const cyanHover = SUPPORTING_UI_TOKENS.find(
      (t) => t.token === "--color-interactive-primary-hover",
    )!.hex;
    const cyanText = SUPPORTING_UI_TOKENS.find((t) => t.token === "--color-accent-text")!.hex;
    const muted = SUPPORTING_UI_TOKENS.find((t) => t.token === "--color-muted-foreground")!.hex;

    expect(contrastRatio(white, deepNavy)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(white, secondaryNavy)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(deepNavy, white)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(deepNavy, lightSurface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(deepNavy, cyanTint)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(deepNavy, roboCyan)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(deepNavy, cyanHover)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(roboCyan, deepNavy)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(roboCyan, secondaryNavy)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(cyanText, white)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(muted, white)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(muted, lightSurface)).toBeGreaterThanOrEqual(4.5);
  });

  it("defines all 14 typography levels with English and Arabic samples", () => {
    expect(TYPOGRAPHY_SCALE).toHaveLength(14);
    for (const entry of TYPOGRAPHY_SCALE) {
      expect(entry.sampleEn.length).toBeGreaterThan(0);
      expect(entry.sampleAr.length).toBeGreaterThan(0);
    }
  });
});
