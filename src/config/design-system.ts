export const BREAKPOINTS = {
  xs: 375,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
} as const;

export interface OfficialBrandColor {
  name: string;
  hex: string;
  rgb: string;
  token: string;
  usage: string;
}

/**
 * Official Approved ROBO Brand Palette.
 * These six hexadecimal values are mandatory and must not be modified.
 */
export const OFFICIAL_ROBO_PALETTE: readonly OfficialBrandColor[] = [
  {
    name: "Deep Navy",
    hex: "#09264A",
    rgb: "9, 38, 74",
    token: "--color-brand-primary",
    usage: "Primary brand color, headings, navigation, dark hero & footer surfaces, primary text",
  },
  {
    name: "ROBO Cyan",
    hex: "#08BFE5",
    rgb: "8, 191, 229",
    token: "--color-brand-accent",
    usage: "Primary accent, CTA buttons, active indicators, highlights, focus rings",
  },
  {
    name: "White",
    hex: "#FFFFFF",
    rgb: "255, 255, 255",
    token: "--color-background",
    usage: "Main content backgrounds, cards, form inputs, text on dark surfaces",
  },
  {
    name: "Light Surface",
    hex: "#F3F7FA",
    rgb: "243, 247, 250",
    token: "--color-surface-secondary",
    usage: "Secondary backgrounds, alternating page sections, subtle surfaces",
  },
  {
    name: "Secondary Navy",
    hex: "#173B5D",
    rgb: "23, 59, 93",
    token: "--color-brand-secondary",
    usage: "Secondary dark surfaces, secondary buttons, footer subdivisions, hover states",
  },
  {
    name: "Cyan Tint",
    hex: "#DDF7FC",
    rgb: "221, 247, 252",
    token: "--color-surface-accent",
    usage: "Highlighted cards, soft accent backgrounds, icon badges, subtle emphasis",
  },
] as const;

export const SUPPORTING_UI_TOKENS = [
  {
    name: "Border",
    hex: "#DCE6ED",
    token: "--color-border",
    usage: "Card borders, dividers, subtle structural separation",
  },
  {
    name: "Interactive Cyan Hover",
    hex: "#079FC1",
    token: "--color-interactive-primary-hover",
    usage: "Primary CTA hover state (4.86:1 contrast with Deep Navy text)",
  },
  {
    name: "Cyan Text (Light Surface)",
    hex: "#077E9B",
    token: "--color-accent-text",
    usage: "AA-compliant cyan text links & overlines on white surfaces (4.70:1)",
  },
  {
    name: "Muted Text",
    hex: "#47627D",
    token: "--color-muted-foreground",
    usage: "Supporting copy & metadata on white/light surfaces (6.34:1 / 5.89:1)",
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
    sampleEn: "ROBO ECOSYSTEM · DESIGN SYSTEM",
    sampleAr: "منظومة روبو · نظام التصميم",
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
