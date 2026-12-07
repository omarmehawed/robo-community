"use client";

import { CheckCircle2 } from "lucide-react";
import Image from "next/image";
import { Grid, Stack } from "@/components/layouts";
import { BrandWordmark, SectionHeader } from "@/components/shared";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Separator,
} from "@/components/ui";
import {
  OFFICIAL_ROBO_PALETTE,
  SUPPORTING_UI_TOKENS,
  TYPOGRAPHY_SCALE,
} from "@/config/design-system";

export interface FoundationsSectionProps {
  dir: "ltr" | "rtl";
}

const SPACING_TOKENS = [
  { name: "Tight", token: "--space-tight", px: "4px", barClass: "w-1" },
  { name: "Small", token: "--space-small", px: "8px", barClass: "w-2" },
  { name: "Medium", token: "--space-medium", px: "16px", barClass: "w-4" },
  { name: "Large", token: "--space-large", px: "24px", barClass: "w-6" },
  { name: "Section", token: "--space-section", px: "48px", barClass: "w-12" },
  { name: "Page", token: "--space-page", px: "64px", barClass: "w-16" },
];

const RADIUS_TOKENS = [
  { name: "Small", token: "--radius-sm (4px)", cls: "rounded-sm" },
  { name: "Medium", token: "--radius-md (8px)", cls: "rounded-md" },
  { name: "Large", token: "--radius-lg (12px)", cls: "rounded-lg" },
  { name: "Extra Large", token: "--radius-xl (16px)", cls: "rounded-xl" },
  { name: "Full", token: "--radius-full", cls: "rounded-full" },
];

const SHADOW_TOKENS = [
  { name: "None", cls: "shadow-none" },
  { name: "Subtle", cls: "shadow-subtle" },
  { name: "Card", cls: "shadow-card" },
  { name: "Elevated", cls: "shadow-elevated" },
  { name: "Modal", cls: "shadow-modal" },
];

export function FoundationsSection({ dir }: FoundationsSectionProps) {
  const isRtl = dir === "rtl";

  return (
    <Stack gap="section">
      {/* 1. Official Brand Assets & Wordmark */}
      <section aria-labelledby="section-brand">
        <SectionHeader
          title={
            isRtl ? "1. الهوية البصرية وأصول الشعار" : "1. Brand Identity & Supplied Logo Asset"
          }
          description={
            isRtl
              ? "لوحة ألوان روبو الرسمية المعتمدة مطبّقة عالمياً عبر الرموز التصميمية المركزية."
              : "Official approved ROBO color palette applied globally via centralized semantic tokens."
          }
        />
        <Grid cols={2} gap="medium" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>
                  {isRtl ? "الشعار المرفق (JPEG)" : "Supplied Logo Asset (JPEG)"}
                </CardTitle>
                <Badge variant="neutral">1024×1024</Badge>
              </div>
              <CardDescription>
                <code>public/images/brand/robo-logo.png</code>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border-border bg-surface flex items-center justify-center rounded-lg border p-4">
                <Image
                  src="/images/brand/robo-logo.png"
                  alt="Supplied ROBO logo asset"
                  width={260}
                  height={110}
                  className="h-auto w-60 object-contain"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>
                  {isRtl
                    ? "العلامة النصية على الأسطح الفاتحة والداكنة"
                    : "Wordmark on Light & Dark Surfaces"}
                </CardTitle>
                <Badge variant="success" icon={<CheckCircle2 className="h-3 w-3" />}>
                  {isRtl ? "الألوان الرسمية" : "Official Palette"}
                </Badge>
              </div>
              <CardDescription>Learn. Build. Innovate. Compete.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="border-border bg-surface flex items-center justify-between rounded-lg border p-4">
                <BrandWordmark showPlatformLabel />
                <Badge variant="accent">Light Surface</Badge>
              </div>
              <div className="border-brand-accent/35 bg-brand-primary text-text-inverse flex items-center justify-between rounded-lg border p-4">
                <BrandWordmark showPlatformLabel inverse />
                <span className="type-caption text-brand-accent font-semibold">
                  Deep Navy #09264A
                </span>
              </div>
            </CardContent>
          </Card>
        </Grid>
      </section>

      <Separator />

      {/* 2. Official Approved ROBO Color Palette */}
      <section aria-labelledby="section-palettes">
        <SectionHeader
          title={
            isRtl
              ? "2. لوحة ألوان روبو الرسمية المعتمدة"
              : "2. Official Approved ROBO Color Palette"
          }
          description={
            isRtl
              ? "الألوان الستة المعتمدة مع قيمها السداسية الدقيقة واستخداماتها الرسمية."
              : "All six mandatory ROBO brand colors with exact HEX values, RGB equivalents, and primary usage."
          }
          actions={
            <Badge variant="success" icon={<CheckCircle2 className="h-3 w-3" />}>
              {isRtl ? "معتمدة ومفعّلة" : "Approved & Active"}
            </Badge>
          }
        />

        <Grid cols={3} gap="medium" className="mt-4">
          {OFFICIAL_ROBO_PALETTE.map((color) => (
            <Card key={color.hex} className="overflow-hidden">
              <div
                className="border-border flex h-24 items-end justify-between border-b p-3"
                style={{ backgroundColor: color.hex }}
              >
                <span
                  className="rounded-sm px-2 py-0.5 font-mono text-xs font-semibold"
                  style={{
                    backgroundColor:
                      color.hex === "#09264A" || color.hex === "#173B5D" ? "#FFFFFF" : "#09264A",
                    color:
                      color.hex === "#09264A" || color.hex === "#173B5D" ? "#09264A" : "#FFFFFF",
                  }}
                >
                  {color.hex}
                </span>
              </div>
              <CardHeader>
                <CardTitle>{color.name}</CardTitle>
                <CardDescription>
                  <code>{color.token}</code> · rgb({color.rgb})
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="type-body-sm text-muted-foreground">{color.usage}</p>
              </CardContent>
            </Card>
          ))}
        </Grid>

        {/* Supporting UI tokens + Light/Dark Surface Contrast Verification */}
        <Grid cols={2} gap="medium" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>{isRtl ? "رموز الواجهة المساندة" : "Supporting UI Tokens"}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5">
              {SUPPORTING_UI_TOKENS.map((t) => (
                <div
                  key={t.token}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="border-border h-5 w-5 shrink-0 rounded-sm border"
                      style={{ backgroundColor: t.hex }}
                    />
                    <span className="text-brand-primary font-medium">{t.name}</span>
                  </div>
                  <code className="type-mono text-muted-foreground break-all">
                    {t.hex} · {t.token}
                  </code>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                {isRtl ? "أمثلة الأسطح الفاتحة والداكنة" : "Light & Dark Surface Hierarchy"}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5 text-sm">
              <div className="border-border bg-surface text-brand-primary rounded-md border p-3">
                White Surface (#FFFFFF) · Deep Navy Text (15.13:1)
              </div>
              <div className="border-border bg-surface-secondary text-brand-primary rounded-md border p-3">
                Light Surface (#F3F7FA) · Deep Navy Text (14.05:1)
              </div>
              <div className="border-brand-accent/50 bg-surface-accent text-brand-primary rounded-md border p-3">
                Cyan Tint (#DDF7FC) · Deep Navy Text (13.54:1)
              </div>
              <div className="border-brand-accent/40 bg-brand-primary text-text-inverse rounded-md border p-3">
                Deep Navy (#09264A) · White Text (15.13:1) &{" "}
                <span className="text-brand-accent font-semibold">ROBO Cyan Accent (6.91:1)</span>
              </div>
              <div className="bg-brand-secondary text-text-inverse rounded-md p-3">
                Secondary Navy (#173B5D) · White Text (11.54:1)
              </div>
            </CardContent>
          </Card>
        </Grid>
      </section>

      <Separator />

      {/* 3. Typography Scale */}
      <section aria-labelledby="section-typography">
        <SectionHeader
          title={isRtl ? "3. نظام الخطوط والتدرج الطباعي" : "3. Typography System (14-Level Scale)"}
          description="Geist (Latin) · Noto Sans Arabic (Arabic) · Geist Mono (Technical). Unchanged typography hierarchy."
        />
        <Card className="mt-4">
          <CardContent className="divide-border-subtle divide-y pt-2">
            {TYPOGRAPHY_SCALE.map((item) => (
              <div
                key={item.token}
                className="flex flex-col gap-1.5 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
              >
                <div className="flex shrink-0 items-center gap-2 sm:w-52">
                  <span className="type-caption text-brand-primary font-semibold">
                    {item.label}
                  </span>
                  <code className="type-mono text-muted-foreground text-[11px]">.{item.token}</code>
                </div>
                <p className={`${item.token} text-brand-primary flex-1`}>
                  {isRtl ? item.sampleAr : item.sampleEn}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      <Separator />

      {/* 4, 5, 6. Spacing, Radius, Shadows & Z-Index */}
      <section aria-labelledby="section-tokens">
        <SectionHeader
          title={
            isRtl
              ? "4–6. المسافات، الحواف، الظلال، والطبقات"
              : "4–6. Spacing, Radius, Shadows & Z-Index"
          }
        />
        <Grid cols={3} gap="medium" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>{isRtl ? "المسافات" : "Spacing Scale"}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5">
              {SPACING_TOKENS.map((s) => (
                <div key={s.token} className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-muted-foreground">
                    {s.name} ({s.px})
                  </span>
                  <div className="flex items-center gap-2">
                    <span className={`bg-brand-primary h-3 rounded-xs ${s.barClass}`} />
                    <code className="type-mono text-muted-foreground text-[11px]">{s.token}</code>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{isRtl ? "استدارة الحواف" : "Border Radius"}</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              {RADIUS_TOKENS.map((r) => (
                <div
                  key={r.name}
                  className={`border-border bg-surface-secondary flex h-14 flex-col items-center justify-center border text-center ${r.cls}`}
                >
                  <span className="text-brand-primary text-xs font-medium">{r.name}</span>
                  <span className="text-muted-foreground text-[10px]">{r.token}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{isRtl ? "الظلال ومقياس Z-Index" : "Shadows & Z-Index"}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2">
                {SHADOW_TOKENS.map((sh) => (
                  <div
                    key={sh.name}
                    className={`border-border bg-surface text-brand-primary rounded-md border p-2.5 text-center text-xs ${sh.cls}`}
                  >
                    {sh.name}
                  </div>
                ))}
              </div>
              <p className="type-mono text-muted-foreground mt-1 text-[11px]">
                z: base(0) · sticky(10) · dropdown(20) · tooltip(30) · drawer(40) · modal(50) ·
                toast(60)
              </p>
            </CardContent>
          </Card>
        </Grid>
      </section>
    </Stack>
  );
}
