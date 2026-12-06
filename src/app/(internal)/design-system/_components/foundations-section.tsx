"use client";

import { CheckCircle2, Palette } from "lucide-react";
import Image from "next/image";
import { Container, Grid, Stack } from "@/components/layouts";
import { BrandWordmark, SectionHeader } from "@/components/shared";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Separator,
} from "@/components/ui";
import { PALETTE_PROPOSALS, TYPOGRAPHY_SCALE, type PaletteId } from "@/config/design-system";

export interface FoundationsSectionProps {
  dir: "ltr" | "rtl";
  palette: PaletteId;
  onPaletteChange: (palette: PaletteId) => void;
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

export function FoundationsSection({ dir, palette, onPaletteChange }: FoundationsSectionProps) {
  const isRtl = dir === "rtl";

  return (
    <Stack gap="section">
      {/* 1. Brand Identity Proposal & Asset Audit */}
      <section aria-labelledby="section-brand">
        <SectionHeader
          title={
            isRtl
              ? "1. مقترح الهوية البصرية وتدقيق الأصول"
              : "1. Brand Identity Proposal & Asset Audit"
          }
          description={
            isRtl
              ? "الشعار المرفق محفوظ كأصل حالي قيد المراجعة، بينما تستخدم المكونات العلامة النصية المؤقتة حتى اعتماد ملفات SVG."
              : "Supplied ROBO logo asset preserved for review. UI components use the provisional text wordmark until SVG/transparent PNG assets are approved."
          }
        />
        <Grid cols={2} gap="medium" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>
                  {isRtl ? "الشعار المرفق (JPEG)" : "Supplied Logo Asset (JPEG)"}
                </CardTitle>
                <Badge variant="warning">{isRtl ? "قيد الاعتماد" : "Pending Approval"}</Badge>
              </div>
              <CardDescription>
                <code>public/images/brand/robo-logo.jpg</code> · 1024×1024 · White background
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border-border-subtle flex items-center justify-center rounded-lg border bg-white p-4">
                <Image
                  src="/images/brand/robo-logo.jpg"
                  alt="Supplied ROBO logo asset"
                  width={260}
                  height={110}
                  className="h-auto w-60 object-contain"
                />
              </div>
              <p className="type-caption text-muted-foreground mt-3">
                {isRtl
                  ? "الأصول المفقودة: شعار SVG، نسخة PNG شفافة، نسخة أحادية اللون، نسخة للخلفيات الداكنة، وأيقونة الموقع Favicon."
                  : "Missing assets: SVG vector, transparent PNG, monochrome mark, dark-surface variant, and favicons."}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>
                  {isRtl ? "العلامة النصية المؤقتة" : "Provisional UI Wordmark"}
                </CardTitle>
                <Badge variant="info">{isRtl ? "مؤقت" : "Provisional"}</Badge>
              </div>
              <CardDescription>
                {isRtl
                  ? "الشعار المقترح: تعلّم. ابنِ. ابتكر. نافِس."
                  : "Proposed tagline: Learn. Build. Innovate. Compete."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border-border-subtle bg-surface-secondary flex flex-col gap-4 rounded-lg border p-6">
                <BrandWordmark showPlatformLabel />
                <p className="type-body-sm text-foreground-secondary">
                  {isRtl
                    ? "هوية هندسية تقنية حديثة توازن بين الاحترافية والابتكار الطلابي."
                    : "Engineering-oriented, modern, and confident — built for a student robotics community."}
                </p>
              </div>
            </CardContent>
          </Card>
        </Grid>
      </section>

      <Separator />

      {/* 2. Three Proposed Color Directions */}
      <section aria-labelledby="section-palettes">
        <SectionHeader
          title={
            isRtl
              ? "2. مقترحات الألوان الثلاثة (معاينة حية)"
              : "2. Three Proposed Color Directions (Live Preview)"
          }
          description={
            isRtl
              ? "التبديل هنا يؤثر على هذه الصفحة فقط. التطبيق العام يبقى على الألوان المحايدة المؤقتة حتى الموافقة."
              : "Switching directions scopes tokens to this showcase only. The global application stays on neutral provisional tokens until approval."
          }
          actions={
            <Button
              variant={palette === "provisional" ? "primary" : "outline"}
              size="sm"
              onClick={() => onPaletteChange("provisional")}
            >
              {isRtl ? "المحايد المؤقت" : "Neutral Provisional"}
            </Button>
          }
        />

        <Alert
          variant="info"
          className="mt-4"
          title={isRtl ? "بوابة اعتماد الهوية" : "Brand Approval Gate"}
        >
          {isRtl
            ? "اختر أي اتجاه أدناه لمقارنة كافة المكونات والأزرار والبطاقات والجداول مباشرة."
            : "Click Preview on any direction below to evaluate all buttons, forms, cards, and tables live."}
        </Alert>

        <Grid cols={3} gap="medium" className="mt-4">
          {PALETTE_PROPOSALS.map((dirProposal) => {
            const active = palette === dirProposal.id;
            return (
              <Card key={dirProposal.id} variant={active ? "highlighted" : "standard"}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle>{dirProposal.name}</CardTitle>
                    {active ? (
                      <Badge variant="success" icon={<CheckCircle2 className="h-3 w-3" />}>
                        {isRtl ? "قيد المعاينة" : "Previewing"}
                      </Badge>
                    ) : null}
                  </div>
                  <CardDescription>{dirProposal.subtitle}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <p className="type-body-sm text-foreground-secondary">{dirProposal.summary}</p>
                  <div className="grid grid-cols-3 gap-1.5 xl:grid-cols-5">
                    {dirProposal.swatches.slice(0, 15).map((sw) => (
                      <div key={sw.token} className="flex min-w-0 flex-col items-center gap-1">
                        <span
                          className="border-border-subtle h-7 w-full rounded-sm border"
                          style={{ backgroundColor: sw.hex }}
                          title={`${sw.label}: ${sw.hex} (rgb ${sw.rgb})`}
                        />
                        <span className="text-muted-foreground max-w-full truncate font-mono text-[10px]">
                          {sw.hex}
                        </span>
                      </div>
                    ))}
                  </div>
                  <Button
                    variant={active ? "primary" : "outline"}
                    size="sm"
                    fullWidth
                    leadingIcon={<Palette className="h-3.5 w-3.5" />}
                    onClick={() => onPaletteChange(dirProposal.id)}
                  >
                    {active
                      ? isRtl
                        ? "معاينة نشطة"
                        : "Active Preview"
                      : isRtl
                        ? "معاينة هذا الاتجاه"
                        : "Preview Direction"}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </Grid>
      </section>

      <Separator />

      {/* 3. Typography Scale */}
      <section aria-labelledby="section-typography">
        <SectionHeader
          title={isRtl ? "3. نظام الخطوط والتدرج الطباعي" : "3. Typography System (14-Level Scale)"}
          description="Geist (Latin) · Noto Sans Arabic (Arabic) · Geist Mono (Technical). Arabic resets letter-spacing and increases line-height automatically."
        />
        <Card className="mt-4">
          <CardContent className="divide-border-subtle divide-y pt-2">
            {TYPOGRAPHY_SCALE.map((item) => (
              <div
                key={item.token}
                className="flex flex-col gap-1.5 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
              >
                <div className="flex shrink-0 items-center gap-2 sm:w-52">
                  <span className="type-caption text-foreground font-semibold">{item.label}</span>
                  <code className="type-mono text-muted-foreground text-[11px]">.{item.token}</code>
                </div>
                <p className={`${item.token} text-foreground flex-1`}>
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
                    <span className={`bg-primary h-3 rounded-xs ${s.barClass}`} />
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
                  <span className="text-xs font-medium">{r.name}</span>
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
                    className={`border-border-subtle bg-surface rounded-md border p-2.5 text-center text-xs ${sh.cls}`}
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

      <Container size="full" className="hidden" />
    </Stack>
  );
}
