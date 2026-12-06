export const BREAKPOINTS = {
  xs: 375,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
} as const;

export type PaletteId = "provisional" | "direction-a" | "direction-b" | "direction-c";

export interface PaletteSwatch {
  token: string;
  label: string;
  hex: string;
  rgb: string;
}

export interface PaletteProposal {
  id: Exclude<PaletteId, "provisional">;
  name: string;
  subtitle: string;
  summary: string;
  identityRationale: string;
  strengths: readonly string[];
  weaknesses: readonly string[];
  swatches: readonly PaletteSwatch[];
}

export const PALETTE_PROPOSALS: readonly PaletteProposal[] = [
  {
    id: "direction-a",
    name: "Direction A — Precision Circuit",
    subtitle: "Logo-Native Deep Navy & Electric Signal Blue",
    summary:
      "Harmonizes directly with the supplied ROBO logo: deep robotics navy for structure and AA-verified electric signal blue for interactive focus.",
    identityRationale:
      "Carries the exact navy-and-cyan DNA of the ROBO wordmark into a disciplined engineering UI without neon fatigue.",
    strengths: [
      "Strongest visual continuity with the supplied ROBO logo.",
      "High contrast on light surfaces (Navy #0B1F3A on #F8FAFC exceeds 15:1).",
      "Feels authoritative for both public robotics showcases and dense internal workflows.",
    ],
    weaknesses: [
      "Cool blue-heavy palette requires careful status-color separation from informational blue.",
      "Bright cyan from the logo (#00D4FF) must stay decorative/dark-only to maintain WCAG AA.",
    ],
    swatches: [
      { token: "--color-primary", label: "Primary", hex: "#0B1F3A", rgb: "11, 31, 58" },
      { token: "--color-secondary", label: "Secondary", hex: "#E0F2FE", rgb: "224, 242, 254" },
      { token: "--color-accent", label: "Accent", hex: "#0369A1", rgb: "3, 105, 161" },
      { token: "--color-background", label: "Primary BG", hex: "#F8FAFC", rgb: "248, 250, 252" },
      {
        token: "--color-background-secondary",
        label: "Secondary BG",
        hex: "#EEF4FB",
        rgb: "238, 244, 251",
      },
      { token: "--color-surface", label: "Surface", hex: "#FFFFFF", rgb: "255, 255, 255" },
      {
        token: "--color-surface-elevated",
        label: "Elevated",
        hex: "#FFFFFF",
        rgb: "255, 255, 255",
      },
      { token: "--color-foreground", label: "Primary Text", hex: "#091529", rgb: "9, 21, 41" },
      {
        token: "--color-foreground-secondary",
        label: "Secondary Text",
        hex: "#2B4162",
        rgb: "43, 65, 98",
      },
      {
        token: "--color-muted-foreground",
        label: "Muted Text",
        hex: "#3F5574",
        rgb: "63, 85, 116",
      },
      { token: "--color-border", label: "Border", hex: "#C5D6EA", rgb: "197, 214, 234" },
      { token: "--color-success", label: "Success", hex: "#15803D", rgb: "21, 128, 61" },
      { token: "--color-warning", label: "Warning", hex: "#B45309", rgb: "180, 83, 9" },
      { token: "--color-danger", label: "Error", hex: "#BE123C", rgb: "190, 18, 60" },
      { token: "--color-info", label: "Info", hex: "#0369A1", rgb: "3, 105, 161" },
    ],
  },
  {
    id: "direction-b",
    name: "Direction B — Lab Graphite & Signal Teal",
    subtitle: "Hardware Engineering Studio",
    summary:
      "Neutral carbon graphite paired with technical signal teal for a calm, high-legibility hardware laboratory aesthetic.",
    identityRationale:
      "Evokes oscilloscopes, clean-room hardware benches, and modern developer tools where data and prototypes take center stage.",
    strengths: [
      "Maximum neutrality for photography, hardware builds, and charts.",
      "Signal teal (#0F766E) separates cleanly from info blue and danger red.",
      "Timeless, low visual fatigue during long dashboard sessions.",
    ],
    weaknesses: [
      "Less directly tied to the electric blue in the supplied ROBO logo.",
      "Can feel understated on public recruitment pages without strong photography.",
    ],
    swatches: [
      { token: "--color-primary", label: "Primary", hex: "#111827", rgb: "17, 24, 39" },
      { token: "--color-secondary", label: "Secondary", hex: "#CCFBF1", rgb: "204, 251, 241" },
      { token: "--color-accent", label: "Accent", hex: "#0F766E", rgb: "15, 118, 110" },
      { token: "--color-background", label: "Primary BG", hex: "#FAFAFA", rgb: "250, 250, 250" },
      {
        token: "--color-background-secondary",
        label: "Secondary BG",
        hex: "#F2F4F5",
        rgb: "242, 244, 245",
      },
      { token: "--color-surface", label: "Surface", hex: "#FFFFFF", rgb: "255, 255, 255" },
      {
        token: "--color-surface-elevated",
        label: "Elevated",
        hex: "#FFFFFF",
        rgb: "255, 255, 255",
      },
      { token: "--color-foreground", label: "Primary Text", hex: "#111827", rgb: "17, 24, 39" },
      {
        token: "--color-foreground-secondary",
        label: "Secondary Text",
        hex: "#374151",
        rgb: "55, 65, 81",
      },
      { token: "--color-muted-foreground", label: "Muted Text", hex: "#4B5563", rgb: "75, 85, 99" },
      { token: "--color-border", label: "Border", hex: "#D1D5DB", rgb: "209, 213, 219" },
      { token: "--color-success", label: "Success", hex: "#15803D", rgb: "21, 128, 61" },
      { token: "--color-warning", label: "Warning", hex: "#B45309", rgb: "180, 83, 9" },
      { token: "--color-danger", label: "Error", hex: "#B91C1C", rgb: "185, 28, 28" },
      { token: "--color-info", label: "Info", hex: "#1D4ED8", rgb: "29, 78, 216" },
    ],
  },
  {
    id: "direction-c",
    name: "Direction C — Cobalt Blueprint & Amber Lab",
    subtitle: "Industrial Robotics & Competition Energy",
    summary:
      "Vibrant engineering blueprint cobalt paired with deep ink neutrals and high-visibility hardware amber accents.",
    identityRationale:
      "Balances engineering schematics (cobalt) with physical robotics energy (amber safety/competition accents) suited to a student competition community.",
    strengths: [
      "High visual energy and unmistakable CTAs for recruitment and competitions.",
      "Warm amber accent creates clear contrast against cool cobalt structure.",
      "Distinctive compared to monochrome SaaS dashboards.",
    ],
    weaknesses: [
      "Amber accent must be used sparingly so it is not confused with warning states.",
      "Brighter primary cobalt feels slightly more energetic and less quiet than Navy or Graphite.",
    ],
    swatches: [
      { token: "--color-primary", label: "Primary", hex: "#1D4ED8", rgb: "29, 78, 216" },
      { token: "--color-secondary", label: "Secondary", hex: "#E2E8F0", rgb: "226, 232, 240" },
      { token: "--color-accent", label: "Accent", hex: "#B45309", rgb: "180, 83, 9" },
      { token: "--color-background", label: "Primary BG", hex: "#F8FAFC", rgb: "248, 250, 252" },
      {
        token: "--color-background-secondary",
        label: "Secondary BG",
        hex: "#EFF4FF",
        rgb: "239, 244, 255",
      },
      { token: "--color-surface", label: "Surface", hex: "#FFFFFF", rgb: "255, 255, 255" },
      {
        token: "--color-surface-elevated",
        label: "Elevated",
        hex: "#FFFFFF",
        rgb: "255, 255, 255",
      },
      { token: "--color-foreground", label: "Primary Text", hex: "#0F172A", rgb: "15, 23, 42" },
      {
        token: "--color-foreground-secondary",
        label: "Secondary Text",
        hex: "#334155",
        rgb: "51, 65, 85",
      },
      {
        token: "--color-muted-foreground",
        label: "Muted Text",
        hex: "#475569",
        rgb: "71, 85, 105",
      },
      { token: "--color-border", label: "Border", hex: "#CBD5E1", rgb: "203, 213, 225" },
      { token: "--color-success", label: "Success", hex: "#15803D", rgb: "21, 128, 61" },
      { token: "--color-warning", label: "Warning", hex: "#B45309", rgb: "180, 83, 9" },
      { token: "--color-danger", label: "Error", hex: "#B91C1C", rgb: "185, 28, 28" },
      { token: "--color-info", label: "Info", hex: "#0369A1", rgb: "3, 105, 161" },
    ],
  },
] as const;

export const TYPOGRAPHY_SCALE = [
  {
    token: "type-display-lg",
    label: "Display Large",
    sampleEn: "Learn. Build. Innovate. Compete.",
    sampleAr: "تعلّم. ابنِ. ابتكر. نافِس.",
  },
  {
    token: "type-display-md",
    label: "Display Medium",
    sampleEn: "Engineering Community Platform",
    sampleAr: "منصة مجتمع الروبوتات والهندسة",
  },
  {
    token: "type-display-sm",
    label: "Display Small",
    sampleEn: "Autonomous Systems & Hardware",
    sampleAr: "الأنظمة الذاتية والعتاد الإلكتروني",
  },
  {
    token: "type-h1",
    label: "Heading 1",
    sampleEn: "Section Primary Heading",
    sampleAr: "العنوان الرئيسي للقسم",
  },
  {
    token: "type-h2",
    label: "Heading 2",
    sampleEn: "Subsection Technical Overview",
    sampleAr: "نظرة تقنية على القسم الفرعي",
  },
  {
    token: "type-h3",
    label: "Heading 3",
    sampleEn: "Component Architecture",
    sampleAr: "هيكلة المكونات القابلة لإعادة الاستخدام",
  },
  {
    token: "type-h4",
    label: "Heading 4",
    sampleEn: "Configuration Parameters",
    sampleAr: "إعدادات التكوين التقنية",
  },
  {
    token: "type-body-lg",
    label: "Body Large",
    sampleEn: "ROBO connects robotics engineers, embedded developers, and builders.",
    sampleAr: "تربط منظومة روبو مهندسي الروبوتات ومطوري الأنظمة المدمجة.",
  },
  {
    token: "type-body-md",
    label: "Body Medium",
    sampleEn:
      "Mixed content example: STM32, ROS 2, TypeScript, and PostgreSQL inside ROBO Ecosystem.",
    sampleAr: "مثال لمحتوى مختلط: تطوير أنظمة STM32 و ROS 2 باستخدام TypeScript في منظومة ROBO.",
  },
  {
    token: "type-body-sm",
    label: "Body Small",
    sampleEn: "Secondary descriptions, table cells, and compact metadata.",
    sampleAr: "الأوصاف الثانوية وخلايا الجداول والبيانات المختصرة.",
  },
  {
    token: "type-caption",
    label: "Caption",
    sampleEn: "Updated 2026-12-06 · WCAG 2.2 AA verified",
    sampleAr: "آخر تحديث 2026-12-06 · متوافق مع معايير WCAG 2.2 AA",
  },
  {
    token: "type-overline",
    label: "Overline",
    sampleEn: "PHASE 2 · DESIGN SYSTEM",
    sampleAr: "المرحلة الثانية · نظام التصميم",
  },
  {
    token: "type-label",
    label: "Label",
    sampleEn: "Form Field Label",
    sampleAr: "تسمية حقل النموذج",
  },
  {
    token: "type-mono",
    label: "Technical / Mono",
    sampleEn: "ROBO-2026-0042 · GET /api/health · 12ms",
    sampleAr: "ROBO-2026-0042 · GET /api/health · 12ms",
  },
] as const;
