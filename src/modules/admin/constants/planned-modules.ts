export interface PlannedAdminModule {
  slug: string;
  phaseLabelEn: string;
  phaseLabelAr: string;
  status: "planned" | "coming_soon";
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
}

export const PLANNED_ADMIN_MODULES: readonly PlannedAdminModule[] = [
  {
    slug: "reports-analytics",
    phaseLabelEn: "Phase 14",
    phaseLabelAr: "المرحلة 14",
    status: "planned",
    titleEn: "Reports & Analytics",
    titleAr: "التقارير والتحليلات",
    descriptionEn:
      "Operational dashboards, committee engagement reports, and exportable summaries.",
    descriptionAr: "لوحات التحليل التشغيلي وتقارير نشاط اللجان والملخصات القابلة للتصدير.",
  },
  {
    slug: "projects",
    phaseLabelEn: "Deferred",
    phaseLabelAr: "مؤجّل",
    status: "coming_soon",
    titleEn: "Projects Management",
    titleAr: "إدارة المشاريع",
    descriptionEn:
      "Projects Management is deferred to a future phase and is intentionally not active yet.",
    descriptionAr: "وحدة إدارة المشاريع مؤجلة لمرحلة مستقبلية وغير مفعّلة حالياً.",
  },
  {
    slug: "learning",
    phaseLabelEn: "Deferred",
    phaseLabelAr: "مؤجّل",
    status: "coming_soon",
    titleEn: "Learning (LMS)",
    titleAr: "التعلّم (LMS)",
    descriptionEn:
      "The Learning Management System (LMS) is deferred to a future phase and is intentionally not active yet.",
    descriptionAr: "نظام إدارة التعلّم (LMS) مؤجل لمرحلة مستقبلية وغير مفعّل حالياً.",
  },
] as const;

export function getPlannedAdminModuleBySlug(slug: string): PlannedAdminModule | undefined {
  return PLANNED_ADMIN_MODULES.find((m) => m.slug === slug);
}
