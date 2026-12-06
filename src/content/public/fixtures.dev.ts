import { type PublicCompetitionRecord, type PublicEventRecord } from "./types";

/**
 * ISOLATED NON-PRODUCTION TEST FIXTURES ONLY.
 *
 * Strictly ignored whenever `NODE_ENV === "production"` (enforced in repository.ts).
 * Used exclusively by automated E2E/integration tests when `PUBLIC_TEST_FIXTURES=1`
 * to verify detail pages, filters, share fallback, and unpublished-slug 404 guards.
 */
export const TEST_FIXTURE_EVENTS: readonly PublicEventRecord[] = [
  {
    slug: "test-fixture-embedded-workshop",
    published: true,
    isFixture: true,
    title: {
      en: "[TEST FIXTURE] Embedded Systems Hands-On Workshop",
      ar: "[بيانات اختبار] ورشة عملية في الأنظمة المدمجة",
    },
    summary: {
      en: "Test fixture event verifying event detail rendering, filtering, and share controls.",
      ar: "فعالية اختبارية للتحقق من عرض التفاصيل والتصفية وزر المشاركة.",
    },
    description: {
      en: "This non-production test fixture validates the reusable Event Details layout, semantic status badges, breadcrumb navigation, and Web Share / copy-link fallback.",
      ar: "تُستخدم هذه الفعالية الاختبارية في بيئة التطوير فقط للتحقق من تخطيط صفحة تفاصيل الفعالية وشارات الحالة والمشاركة.",
    },
    dateIso: "2027-03-15T14:00:00.000Z",
    location: {
      en: "Engineering Lab (Test Fixture)",
      ar: "مختبر الهندسة (بيانات اختبار)",
    },
    format: {
      en: "In-Person Workshop",
      ar: "ورشة حضورية",
    },
    status: "upcoming",
    committeeSlug: "core-tech",
  },
  {
    slug: "test-fixture-past-session",
    published: true,
    isFixture: true,
    title: {
      en: "[TEST FIXTURE] Past Technical Session",
      ar: "[بيانات اختبار] جلسة تقنية سابقة",
    },
    summary: {
      en: "Test fixture verifying past-event filtering.",
      ar: "فعالية اختبارية للتحقق من تصفية الفعاليات السابقة.",
    },
    description: {
      en: "Completed fixture record used only for automated filter verification.",
      ar: "سجل اختباري مكتمل يُستخدم للتحقق الآلي من التصفية فقط.",
    },
    dateIso: "2025-11-10T14:00:00.000Z",
    location: {
      en: "Online (Test Fixture)",
      ar: "عبر الإنترنت (بيانات اختبار)",
    },
    format: {
      en: "Technical Session",
      ar: "جلسة تقنية",
    },
    status: "completed",
    committeeSlug: "it",
  },
  {
    slug: "test-fixture-unpublished-draft",
    published: false,
    isFixture: true,
    title: {
      en: "[TEST FIXTURE] Unpublished Draft Event",
      ar: "[بيانات اختبار] مسودة فعالية غير منشورة",
    },
    summary: {
      en: "Must never be exposed publicly.",
      ar: "يجب ألا تظهر للعامة أبداً.",
    },
    description: {
      en: "Draft fixture used to prove unpublished slugs return HTTP 404.",
      ar: "مسودة اختبارية لإثبات أن الروابط غير المنشورة تُرجع 404.",
    },
    dateIso: "2027-06-01T10:00:00.000Z",
    location: { en: "Internal", ar: "داخلي" },
    format: { en: "Draft", ar: "مسودة" },
    status: "upcoming",
  },
];

export const TEST_FIXTURE_COMPETITIONS: readonly PublicCompetitionRecord[] = [
  {
    slug: "test-fixture-robotics-challenge",
    published: true,
    isFixture: true,
    name: {
      en: "[TEST FIXTURE] Autonomous Robotics Challenge",
      ar: "[بيانات اختبار] تحدي الروبوتات الذاتية",
    },
    summary: {
      en: "Test fixture competition verifying competition cards, filters, and detail view.",
      ar: "مسابقة اختبارية للتحقق من عرض البطاقات والتصفية وصفحة التفاصيل.",
    },
    description: {
      en: "This non-production test fixture verifies public competition details without exposing private team or participant records.",
      ar: "مسابقة اختبارية للتحقق من عرض التفاصيل العامة دون كشف أي بيانات خاصة بالفرق.",
    },
    category: {
      en: "Autonomous Robotics",
      ar: "الروبوتات الذاتية",
    },
    season: "2027",
    status: "upcoming",
  },
  {
    slug: "test-fixture-unpublished-competition",
    published: false,
    isFixture: true,
    name: {
      en: "[TEST FIXTURE] Unpublished Competition Draft",
      ar: "[بيانات اختبار] مسودة مسابقة غير منشورة",
    },
    summary: { en: "Must return 404.", ar: "يجب أن تُرجع 404." },
    description: { en: "Draft only.", ar: "مسودة فقط." },
    category: { en: "Draft", ar: "مسودة" },
    season: "2027",
    status: "upcoming",
  },
];
