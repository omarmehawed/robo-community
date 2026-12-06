import { type Locale } from "@/i18n";

export interface AdminCopy {
  brandTitle: string;
  brandSubtitle: string;
  navGroups: {
    core: string;
    governance: string;
    planned: string;
    deferred: string;
  };
  nav: {
    overview: string;
    roles: string;
    auditLogs: string;
    settings: string;
    accountSecurity: string;
    publicWebsite: string;
    signOut: string;
    openSidebar: string;
    closeSidebar: string;
    plannedBadge: string;
    comingSoonBadge: string;
  };
  overview: {
    title: string;
    welcomePrefix: string;
    subtitle: string;
    systemStatusTitle: string;
    appStatusLabel: string;
    appOperational: string;
    dbStatusLabel: string;
    dbConnected: string;
    dbDegraded: string;
    envLabel: string;
    authModeLabel: string;
    authModeValue: string;
    statsTitle: string;
    statsSubtitle: string;
    totalUsers: string;
    activeUsers: string;
    activeSessions: string;
    rolesPermissions: string;
    contactInquiries: string;
    auditEvents: string;
    quickActionsTitle: string;
    recentActivityTitle: string;
    recentActivityEmpty: string;
    viewAllAuditLogs: string;
    roadmapTitle: string;
    roadmapSubtitle: string;
  };
  roles: {
    title: string;
    subtitle: string;
    readOnlyNotice: string;
    assignedUsers: string;
    systemRoleBadge: string;
    protectedBadge: string;
    grant: string;
    revoke: string;
    updatedSuccess: string;
    permissionColumn: string;
    scopeColumn: string;
    statusColumn: string;
  };
  audit: {
    title: string;
    subtitle: string;
    immutableNotice: string;
    searchPlaceholder: string;
    allActions: string;
    allResults: string;
    applyFilters: string;
    resetFilters: string;
    emptyTitle: string;
    emptyDescription: string;
    colTime: string;
    colActor: string;
    colAction: string;
    colTarget: string;
    colResult: string;
    systemActor: string;
    previousPage: string;
    nextPage: string;
    pageOf: string;
  };
  settings: {
    title: string;
    subtitle: string;
    readOnlyNotice: string;
    savedSuccess: string;
    generalTitle: string;
    platformNameLabel: string;
    localizationTitle: string;
    defaultLocaleLabel: string;
    securityTitle: string;
    sessionStandardLabel: string;
    sessionRememberLabel: string;
    maxConcurrentLabel: string;
    systemInfoTitle: string;
    passwordAlgoLabel: string;
    passwordAlgoValue: string;
    brandPaletteLabel: string;
    brandPaletteValue: string;
    plannedTitle: string;
    plannedDescription: string;
    saveButton: string;
    savingButton: string;
  };
  placeholder: {
    plannedStatus: string;
    comingSoonStatus: string;
    expectedPhaseLabel: string;
    returnOverview: string;
    noFakeDataNote: string;
  };
}

const adminCopyEn: AdminCopy = {
  brandTitle: "ROBO Admin",
  brandSubtitle: "Control Center",
  navGroups: {
    core: "Overview",
    governance: "Governance & Security",
    planned: "Community Modules",
    deferred: "Deferred Modules",
  },
  nav: {
    overview: "Overview",
    roles: "Roles & Permissions",
    auditLogs: "Audit Logs",
    settings: "System Settings",
    accountSecurity: "Account Security",
    publicWebsite: "Public Website",
    signOut: "Sign Out",
    openSidebar: "Open admin navigation",
    closeSidebar: "Close admin navigation",
    plannedBadge: "Planned",
    comingSoonBadge: "Soon",
  },
  overview: {
    title: "Admin Overview",
    welcomePrefix: "Welcome back,",
    subtitle:
      "Monitor platform health, governance controls, and real administrative activity across ROBO Ecosystem.",
    systemStatusTitle: "System Status",
    appStatusLabel: "Application",
    appOperational: "Operational",
    dbStatusLabel: "Database",
    dbConnected: "Connected",
    dbDegraded: "Degraded",
    envLabel: "Environment",
    authModeLabel: "Authentication",
    authModeValue: "PostgreSQL Opaque Sessions",
    statsTitle: "Platform Statistics",
    statsSubtitle: "Live counts derived strictly from currently implemented database modules.",
    totalUsers: "Total Accounts",
    activeUsers: "Active Accounts",
    activeSessions: "Active Sessions",
    rolesPermissions: "Roles / Permissions",
    contactInquiries: "Contact Inquiries",
    auditEvents: "Audit Log Entries",
    quickActionsTitle: "Quick Actions",
    recentActivityTitle: "Recent Audit Activity",
    recentActivityEmpty: "No audit events have been recorded yet.",
    viewAllAuditLogs: "View All Audit Logs",
    roadmapTitle: "Upcoming Platform Modules",
    roadmapSubtitle:
      "Scheduled modules appear as clearly marked placeholders until their dedicated implementation phase.",
  },
  roles: {
    title: "Roles & Permissions",
    subtitle:
      "Inspect platform roles, review granular module permissions, and manage authorized access grants.",
    readOnlyNotice:
      "You have read-only visibility into roles and permissions. Modifying grants requires System Administrator authority.",
    assignedUsers: "assigned accounts",
    systemRoleBadge: "System Role",
    protectedBadge: "Protected",
    grant: "Grant",
    revoke: "Revoke",
    updatedSuccess: "Role permission updated and recorded in the audit log.",
    permissionColumn: "Permission",
    scopeColumn: "Scope",
    statusColumn: "Access",
  },
  audit: {
    title: "Audit Logs",
    subtitle:
      "Immutable, append-only record of security events, authentication attempts, and administrative operations.",
    immutableNotice:
      "Audit records cannot be modified or deleted through the Admin Control Center. Sensitive values are automatically redacted.",
    searchPlaceholder: "Search actor, action, or target...",
    allActions: "All Actions",
    allResults: "All Results",
    applyFilters: "Filter",
    resetFilters: "Reset",
    emptyTitle: "No matching audit entries",
    emptyDescription: "Adjust your filters or check back as administrative actions occur.",
    colTime: "Timestamp",
    colActor: "Actor",
    colAction: "Action",
    colTarget: "Target",
    colResult: "Result",
    systemActor: "System / Anonymous",
    previousPage: "Previous",
    nextPage: "Next",
    pageOf: "Page",
  },
  settings: {
    title: "System Settings",
    subtitle:
      "Configure verified platform foundation settings. Changes are persisted in PostgreSQL and audited.",
    readOnlyNotice:
      "You have read-only access to System Settings. Saving changes requires System Administrator authority.",
    savedSuccess: "System settings saved and recorded in the audit log.",
    generalTitle: "General Application",
    platformNameLabel: "Platform Display Name",
    localizationTitle: "Localization",
    defaultLocaleLabel: "Default Public Locale",
    securityTitle: "Session Policy",
    sessionStandardLabel: "Standard Session TTL (hours)",
    sessionRememberLabel: "Remember-Me Session TTL (days)",
    maxConcurrentLabel: "Max Concurrent Sessions per User",
    systemInfoTitle: "Security & Brand Baseline",
    passwordAlgoLabel: "Password Hashing",
    passwordAlgoValue: "Node.js crypto.scrypt (OWASP N=2^17, r=8, p=1)",
    brandPaletteLabel: "Official ROBO Palette",
    brandPaletteValue: "Deep Navy #09264A · ROBO Cyan #08BFE5 · White #FFFFFF",
    plannedTitle: "Unavailable / Planned Settings",
    plannedDescription:
      "Telegram Bot API credentials (Phase 12), Cloudflare R2 storage settings, and CMS publishing controls will be unlocked in their respective phases.",
    saveButton: "Save Settings",
    savingButton: "Saving...",
  },
  placeholder: {
    plannedStatus: "Planned Module",
    comingSoonStatus: "Coming Soon · Deferred",
    expectedPhaseLabel: "Scheduled Delivery",
    returnOverview: "Return to Admin Overview",
    noFakeDataNote:
      "This module is intentionally not active in Phase 5. No placeholder tables, mock records, or fabricated statistics are displayed.",
  },
};

const adminCopyAr: AdminCopy = {
  brandTitle: "إدارة روبو",
  brandSubtitle: "مركز التحكم",
  navGroups: {
    core: "نظرة عامة",
    governance: "الحوكمة والأمان",
    planned: "وحدات المجتمع",
    deferred: "وحدات مؤجلة",
  },
  nav: {
    overview: "نظرة عامة",
    roles: "الأدوار والصلاحيات",
    auditLogs: "سجلات التدقيق",
    settings: "إعدادات النظام",
    accountSecurity: "أمان الحساب",
    publicWebsite: "الموقع العام",
    signOut: "تسجيل الخروج",
    openSidebar: "فتح قائمة الإدارة",
    closeSidebar: "إغلاق قائمة الإدارة",
    plannedBadge: "مخطط",
    comingSoonBadge: "قريباً",
  },
  overview: {
    title: "نظرة عامة للإدارة",
    welcomePrefix: "مرحباً بعودتك،",
    subtitle: "راقب حالة المنصة وضوابط الحوكمة والنشاط الإداري الفعلي عبر منظومة روبو.",
    systemStatusTitle: "حالة النظام",
    appStatusLabel: "التطبيق",
    appOperational: "يعمل بشكل طبيعي",
    dbStatusLabel: "قاعدة البيانات",
    dbConnected: "متصلة",
    dbDegraded: "متدهورة",
    envLabel: "البيئة",
    authModeLabel: "المصادقة",
    authModeValue: "جلسات PostgreSQL مشفّرة",
    statsTitle: "إحصائيات المنصة",
    statsSubtitle: "إحصائيات حقيقية مستمدة فقط من الوحدات المنفّذة حالياً في قاعدة البيانات.",
    totalUsers: "إجمالي الحسابات",
    activeUsers: "الحسابات النشطة",
    activeSessions: "الجلسات النشطة",
    rolesPermissions: "الأدوار / الصلاحيات",
    contactInquiries: "رسائل التواصل",
    auditEvents: "سجلات التدقيق",
    quickActionsTitle: "إجراءات سريعة",
    recentActivityTitle: "أحدث سجلات التدقيق",
    recentActivityEmpty: "لم يتم تسجيل أي أحداث تدقيق بعد.",
    viewAllAuditLogs: "عرض جميع سجلات التدقيق",
    roadmapTitle: "الوحدات القادمة للمنصة",
    roadmapSubtitle: "تظهر الوحدات المخططة كصفحات تعريفية واضحة حتى موعد تنفيذ مرحلتها المخصصة.",
  },
  roles: {
    title: "الأدوار والصلاحيات",
    subtitle: "استعرض أدوار المنصة وراجع الصلاحيات التفصيلية وأدر منح الصلاحيات المصرح بها.",
    readOnlyNotice:
      "تملك صلاحية القراءة فقط للأدوار والصلاحيات. يتطلب تعديل الصلاحيات صلاحية مدير النظام.",
    assignedUsers: "حسابات معيّنة",
    systemRoleBadge: "دور نظام",
    protectedBadge: "محمي",
    grant: "منح",
    revoke: "سحب",
    updatedSuccess: "تم تحديث صلاحية الدور وتسجيل العملية في سجل التدقيق.",
    permissionColumn: "الصلاحية",
    scopeColumn: "النطاق",
    statusColumn: "الوصول",
  },
  audit: {
    title: "سجلات التدقيق",
    subtitle: "سجل غير قابل للتعديل للأحداث الأمنية ومحاولات المصادقة والعمليات الإدارية.",
    immutableNotice:
      "لا يمكن تعديل أو حذف سجلات التدقيق من مركز التحكم الإداري. يتم تنقيح القيم الحساسة تلقائياً.",
    searchPlaceholder: "ابحث عن الفاعل أو العملية أو الهدف...",
    allActions: "جميع العمليات",
    allResults: "جميع النتائج",
    applyFilters: "تصفية",
    resetFilters: "إعادة ضبط",
    emptyTitle: "لا توجد سجلات مطابقة",
    emptyDescription: "عدّل معايير التصفية أو عد لاحقاً بعد تنفيذ عمليات إدارية.",
    colTime: "التوقيت",
    colActor: "الفاعل",
    colAction: "العملية",
    colTarget: "الهدف",
    colResult: "النتيجة",
    systemActor: "النظام / غير مصادق",
    previousPage: "السابق",
    nextPage: "التالي",
    pageOf: "صفحة",
  },
  settings: {
    title: "إعدادات النظام",
    subtitle:
      "اضبط إعدادات الأساس المعتمدة للمنصة. يتم حفظ التغييرات في PostgreSQL وتوثيقها في سجل التدقيق.",
    readOnlyNotice:
      "تملك صلاحية القراءة فقط لإعدادات النظام. يتطلب حفظ التعديلات صلاحية مدير النظام.",
    savedSuccess: "تم حفظ إعدادات النظام وتوثيقها في سجل التدقيق.",
    generalTitle: "الإعدادات العامة للتطبيق",
    platformNameLabel: "اسم المنصة الظاهر",
    localizationTitle: "اللغة والتوطين",
    defaultLocaleLabel: "اللغة الافتراضية للموقع العام",
    securityTitle: "سياسة الجلسات",
    sessionStandardLabel: "مدة الجلسة القياسية (بالساعات)",
    sessionRememberLabel: "مدة جلسة تذكّرني (بالأيام)",
    maxConcurrentLabel: "الحد الأقصى للجلسات المتزامنة لكل مستخدم",
    systemInfoTitle: "أساس الأمان والهوية",
    passwordAlgoLabel: "تجزئة كلمات المرور",
    passwordAlgoValue: "Node.js crypto.scrypt (OWASP N=2^17, r=8, p=1)",
    brandPaletteLabel: "لوحة ألوان روبو الرسمية",
    brandPaletteValue: "Deep Navy #09264A · ROBO Cyan #08BFE5 · White #FFFFFF",
    plannedTitle: "إعدادات غير متاحة / مخططة",
    plannedDescription:
      "إعدادات بوت تيليجرام (المرحلة 12)، وتخزين Cloudflare R2، وضوابط إدارة المحتوى ستتفعّل في مراحلها المخصصة.",
    saveButton: "حفظ الإعدادات",
    savingButton: "جاري الحفظ...",
  },
  placeholder: {
    plannedStatus: "وحدة مخططة",
    comingSoonStatus: "قريباً · مؤجلة",
    expectedPhaseLabel: "المرحلة المجدولة",
    returnOverview: "العودة إلى نظرة عامة للإدارة",
    noFakeDataNote:
      "هذه الوحدة غير مفعّلة عمداً في المرحلة الخامسة. لا يتم عرض أي جداول أو بيانات أو إحصائيات وهمية.",
  },
};

export function getAdminCopy(locale: Locale): AdminCopy {
  return locale === "ar" ? adminCopyAr : adminCopyEn;
}
