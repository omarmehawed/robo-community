"use client";

import { Languages } from "lucide-react";
import { Direction } from "radix-ui";
import { useState } from "react";
import { Container, Stack } from "@/components/layouts";
import { BrandWordmark, PageHeader } from "@/components/shared";
import { Badge, Button, ToastProvider, TooltipProvider } from "@/components/ui";
import { type PaletteId } from "@/config/design-system";
import { ControlsSection } from "./controls-section";
import { FeedbackStatesSection } from "./feedback-states-section";
import { FoundationsSection } from "./foundations-section";
import { OverlaysNavSection } from "./overlays-nav-section";

export function ShowcaseClient() {
  const [dir, setDir] = useState<"ltr" | "rtl">("ltr");
  const [palette, setPalette] = useState<PaletteId>("provisional");

  const isRtl = dir === "rtl";

  return (
    <Direction.Provider dir={dir}>
      <TooltipProvider delayDuration={200}>
        <ToastProvider>
          <div
            id="top"
            dir={dir}
            lang={isRtl ? "ar" : "en"}
            data-palette-preview={palette === "provisional" ? undefined : palette}
            className="bg-background text-foreground min-h-dvh transition-colors"
          >
            {/* Sticky internal review toolbar */}
            <div className="border-border-subtle bg-surface/95 sticky top-0 z-[var(--z-sticky)] border-b backdrop-blur-xs">
              <Container
                size="dashboard"
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="flex items-center gap-3">
                  <BrandWordmark showPlatformLabel />
                  <Badge variant="warning">
                    {isRtl ? "معاينة داخلية فقط" : "Internal Dev Showcase"}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className="flex flex-wrap items-center gap-1"
                    role="group"
                    aria-label="Palette preview"
                  >
                    {(
                      [
                        { id: "provisional", label: isRtl ? "محايد" : "Provisional" },
                        { id: "direction-a", label: "Dir A" },
                        { id: "direction-b", label: "Dir B" },
                        { id: "direction-c", label: "Dir C" },
                      ] as const
                    ).map((opt) => (
                      <Button
                        key={opt.id}
                        size="sm"
                        variant={palette === opt.id ? "primary" : "ghost"}
                        onClick={() => setPalette(opt.id)}
                      >
                        {opt.label}
                      </Button>
                    ))}
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    leadingIcon={<Languages className="h-4 w-4" />}
                    onClick={() => setDir((prev) => (prev === "ltr" ? "rtl" : "ltr"))}
                    data-testid="toggle-direction"
                  >
                    {isRtl ? "Switch to English (LTR)" : "التبديل إلى العربية (RTL)"}
                  </Button>
                </div>
              </Container>
            </div>

            <Container size="dashboard" className="py-8">
              <Stack gap="section">
                <PageHeader
                  overline={isRtl ? "المرحلة الثانية · نظام التصميم" : "PHASE 2 · DESIGN SYSTEM"}
                  title={
                    isRtl
                      ? "مكتبة مكونات وهوية منظومة روبو"
                      : "ROBO Ecosystem Design System Showcase"
                  }
                  description={
                    isRtl
                      ? "صفحة مراجعة داخلية تعرض المكونات الحقيقية والرموز التصميمية ومقترحات الألوان الثلاثة في الاتجاهين."
                      : "Internal engineering review surface displaying real reusable components, centralized tokens, and the three proposed color directions."
                  }
                />

                <FoundationsSection dir={dir} palette={palette} onPaletteChange={setPalette} />
                <ControlsSection dir={dir} />
                <OverlaysNavSection dir={dir} />
                <FeedbackStatesSection dir={dir} />
              </Stack>
            </Container>
          </div>
        </ToastProvider>
      </TooltipProvider>
    </Direction.Provider>
  );
}
