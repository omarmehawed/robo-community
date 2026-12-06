"use client";

import { Languages } from "lucide-react";
import { Direction } from "radix-ui";
import { useState } from "react";
import { Container, Stack } from "@/components/layouts";
import { BrandWordmark, PageHeader } from "@/components/shared";
import { Badge, Button, ToastProvider, TooltipProvider } from "@/components/ui";
import { ControlsSection } from "./controls-section";
import { FeedbackStatesSection } from "./feedback-states-section";
import { FoundationsSection } from "./foundations-section";
import { OverlaysNavSection } from "./overlays-nav-section";

export function ShowcaseClient() {
  const [dir, setDir] = useState<"ltr" | "rtl">("ltr");
  const isRtl = dir === "rtl";

  return (
    <Direction.Provider dir={dir}>
      <TooltipProvider delayDuration={200}>
        <ToastProvider>
          <div
            id="top"
            dir={dir}
            lang={isRtl ? "ar" : "en"}
            className="bg-background text-foreground min-h-dvh"
          >
            {/* Sticky internal review toolbar */}
            <div className="border-border bg-surface/95 sticky top-0 z-[var(--z-sticky)] border-b backdrop-blur-xs">
              <Container
                size="dashboard"
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <BrandWordmark showPlatformLabel />
                  <Badge variant="accent">
                    {isRtl ? "لوحة الألوان الرسمية" : "Official ROBO Palette"}
                  </Badge>
                  <Badge variant="warning">
                    {isRtl ? "معاينة داخلية فقط" : "Internal Dev Showcase"}
                  </Badge>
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
              </Container>
            </div>

            <Container size="dashboard" className="py-8">
              <Stack gap="section">
                <PageHeader
                  overline={
                    isRtl ? "نظام التصميم · الألوان الرسمية" : "DESIGN SYSTEM · OFFICIAL PALETTE"
                  }
                  title={
                    isRtl
                      ? "مكتبة مكونات وهوية منظومة روبو"
                      : "ROBO Ecosystem Design System Showcase"
                  }
                  description={
                    isRtl
                      ? "صفحة مراجعة داخلية تعرض المكونات الحقيقية والرموز التصميمية المعتمدة بألوان روبو الرسمية."
                      : "Internal development-only showcase rendering real components with the official approved ROBO brand palette."
                  }
                />

                <FoundationsSection dir={dir} />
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
