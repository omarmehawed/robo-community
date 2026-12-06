import { describe, expect, it } from "vitest";
import { PALETTE_PROPOSALS, TYPOGRAPHY_SCALE } from "@/config/design-system";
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

describe("Design System tokens & WCAG 2.2 AA contrast", () => {
  it("merges Tailwind classes cleanly with cn()", () => {
    expect(cn("px-2 py-2", "px-4", false && "hidden")).toBe("py-2 px-4");
  });

  it("defines 3 distinct color directions with 15 swatches each", () => {
    expect(PALETTE_PROPOSALS).toHaveLength(3);
    const primaries = new Set(
      PALETTE_PROPOSALS.map((p) => p.swatches.find((s) => s.token === "--color-primary")?.hex),
    );
    expect(primaries.size).toBe(3);

    for (const proposal of PALETTE_PROPOSALS) {
      expect(proposal.swatches).toHaveLength(15);
      for (const swatch of proposal.swatches) {
        expect(swatch.hex).toMatch(/^#[0-9A-F]{6}$/i);
      }
    }
  });

  it("meets WCAG 2.2 AA contrast (>= 4.5:1) for text & interactive surfaces in all 3 directions", () => {
    for (const proposal of PALETTE_PROPOSALS) {
      const getHex = (token: string) => proposal.swatches.find((s) => s.token === token)!.hex;

      const surface = getHex("--color-surface");
      const bg = getHex("--color-background");

      // Primary, secondary, and muted text on surface & background
      expect(contrastRatio(getHex("--color-foreground"), bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(getHex("--color-foreground-secondary"), surface)).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(contrastRatio(getHex("--color-muted-foreground"), surface)).toBeGreaterThanOrEqual(
        4.5,
      );

      // White text on primary, accent, and status buttons/badges
      expect(contrastRatio(getHex("--color-primary"), "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(getHex("--color-accent"), "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(getHex("--color-success"), "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(getHex("--color-warning"), "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(getHex("--color-danger"), "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(getHex("--color-info"), "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("defines all 14 typography levels with English and Arabic samples", () => {
    expect(TYPOGRAPHY_SCALE).toHaveLength(14);
    for (const entry of TYPOGRAPHY_SCALE) {
      expect(entry.sampleEn.length).toBeGreaterThan(0);
      expect(entry.sampleAr.length).toBeGreaterThan(0);
    }
  });
});
