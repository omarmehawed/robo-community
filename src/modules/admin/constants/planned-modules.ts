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
    slug: "members",
    phaseLabelEn: "Phase 6",
    phaseLabelAr: "المرحلة 6",
    status: "planned",
    titleEn: "Members",
    titleAr: "الأعضاء",
    descriptionEn:
      "Private member profiles, membership lifecycle (Active, Inactive, Alumni), search, filters, and committee membership history.",
    descriptionAr:
      "ملفات الأعضاء الخاصة، دورة العضوية (نشط، غير نشط، خريج)، البحث والتصفية، وسجل اللجان.",
  },
  {
    slug: "leadership",
    phaseLabelEn: "Phase 6",
    phaseLabelAr: "المرحلة 6",
    status: "planned",
    titleEn: "Leadership",
    titleAr: "القيادة",
    descriptionEn:
      "Board Head, Board Vice Head, Committee Heads, and Committee Vice Heads assignments with preserved historical records.",
    descriptionAr:
      "إدارة تعيينات رئيس ونائب مجلس الإدارة ورؤساء ونواب اللجان السبع مع حفظ السجل التاريخي.",
  },
  {
    slug: "committees",
    phaseLabelEn: "Phase 6",
    phaseLabelAr: "المرحلة 6",
    status: "planned",
    titleEn: "Committees",
    titleAr: "اللجان",
    descriptionEn:
      "Official management of ROBO's seven committees (HR, PR, SM, Core Tech, PI, IT, OC) and transactional committee transfers.",
    descriptionAr:
      "إدارة لجان روبو السبع الرسمية وعمليات الانتقال بين اللجان مع ضمان لجنة نشطة واحدة لكل عضو.",
  },
  {
    slug: "recruitment",
    phaseLabelEn: "Phase 7",
    phaseLabelAr: "المرحلة 7",
    status: "planned",
    titleEn: "Recruitment",
    titleAr: "التقديم والقبول",
    descriptionEn:
      "Recruitment cycles, applicant reviews, interview evaluations, and controlled account provisioning upon acceptance.",
    descriptionAr:
      "إدارة دورات الانضمام ومراجعة الطلبات والمقابلات وتجهيز الحسابات بعد القبول الرسمي.",
  },
  {
    slug: "points-ranks",
    phaseLabelEn: "Phase 8",
    phaseLabelAr: "المرحلة 8",
    status: "planned",
    titleEn: "Points & Ranks",
    titleAr: "النقاط والرتب",
    descriptionEn:
      "Community points ledger, rank progression rules, and verified achievement awards.",
    descriptionAr: "سجل نقاط الأعضاء وقواعد التدرج في الرتب وتوثيق الإنجازات المعتمدة.",
  },
  {
    slug: "tasks",
    phaseLabelEn: "Phase 9",
    phaseLabelAr: "المرحلة 9",
    status: "planned",
    titleEn: "Tasks",
    titleAr: "المهام",
    descriptionEn:
      "Committee and cross-team engineering task tracking, deadlines, and review workflows.",
    descriptionAr: "تتبع مهام اللجان والفرق الهندسية والمواعيد النهائية ومراجعات التسليم.",
  },
  {
    slug: "events-attendance",
    phaseLabelEn: "Phase 10",
    phaseLabelAr: "المرحلة 10",
    status: "planned",
    titleEn: "Events & Attendance",
    titleAr: "الفعاليات والحضور",
    descriptionEn:
      "Internal and public event administration, workshop schedules, and attendance tracking.",
    descriptionAr: "إدارة الفعاليات والورش الداخلية والعامة وتتبع سجلات الحضور.",
  },
  {
    slug: "competitions",
    phaseLabelEn: "Phase 11",
    phaseLabelAr: "المرحلة 11",
    status: "planned",
    titleEn: "Competitions",
    titleAr: "المسابقات",
    descriptionEn:
      "Robotics competition seasons, participating teams, and verified community results.",
    descriptionAr: "إدارة مواسم مسابقات الروبوتات والفرق المشاركة وتوثيق النتائج المعتمدة.",
  },
  {
    slug: "announcements",
    phaseLabelEn: "Phase 12",
    phaseLabelAr: "المرحلة 12",
    status: "planned",
    titleEn: "Announcements",
    titleAr: "الإعلانات",
    descriptionEn:
      "Internal community announcements and structured broadcasts synchronized with official channels.",
    descriptionAr: "إدارة الإعلانات المجتمعية الداخلية والتحديثات المتزامنة مع القنوات الرسمية.",
  },
  {
    slug: "telegram",
    phaseLabelEn: "Phase 12",
    phaseLabelAr: "المرحلة 12",
    status: "planned",
    titleEn: "Telegram",
    titleAr: "تيليجرام",
    descriptionEn:
      "Telegram Bot API integration for verified member notifications and automated alerts.",
    descriptionAr: "تكامل بوت تيليجرام الرسمي لإشعارات الأعضاء والتنبيهات الموثّقة.",
  },
  {
    slug: "cms",
    phaseLabelEn: "Phase 13",
    phaseLabelAr: "المرحلة 13",
    status: "planned",
    titleEn: "CMS",
    titleAr: "إدارة المحتوى",
    descriptionEn:
      "Structured bilingual content management for public pages, partners, and announcements.",
    descriptionAr: "إدارة المحتوى ثنائي اللغة للصفحات العامة والشركاء والإعلانات.",
  },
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
