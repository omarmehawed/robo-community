export type InAppNotificationCategory =
  | "taskAssignments"
  | "pointsAwarded"
  | "competitionUpdates"
  | "securityAlerts"
  | "committeeAnnouncements";

export type InAppNotificationPreferences = Record<InAppNotificationCategory, boolean>;

export const DEFAULT_IN_APP_NOTIFICATION_PREFS: InAppNotificationPreferences = {
  taskAssignments: true,
  pointsAwarded: true,
  competitionUpdates: true,
  securityAlerts: true,
  committeeAnnouncements: true,
};

export const IN_APP_NOTIFICATION_CATEGORIES: ReadonlyArray<{
  key: InAppNotificationCategory;
  labelEn: string;
  labelAr: string;
  descriptionEn: string;
  descriptionAr: string;
}> = [
  {
    key: "taskAssignments",
    labelEn: "Task Assignments & Reviews",
    labelAr: "تكليفات المهام والمراجعات",
    descriptionEn: "In-app alerts when tasks are assigned to you or reviewed.",
    descriptionAr: "تنبيهات داخل المنصة عند إسناد مهمة لك أو مراجعتها.",
  },
  {
    key: "pointsAwarded",
    labelEn: "Points & Achievements",
    labelAr: "النقاط والإنجازات",
    descriptionEn: "In-app alerts when points or badges are awarded to your record.",
    descriptionAr: "تنبيهات داخل المنصة عند إضافة نقاط أو أوسمة إلى سجلك.",
  },
  {
    key: "competitionUpdates",
    labelEn: "Competitions & Submissions",
    labelAr: "المسابقات والتسليمات",
    descriptionEn: "In-app alerts for stage deadlines, submissions, and competition results.",
    descriptionAr: "تنبيهات داخل المنصة لمواعيد المراحل والتسليمات والنتائج.",
  },
  {
    key: "committeeAnnouncements",
    labelEn: "Committee & Community Updates",
    labelAr: "تحديثات اللجان والمجتمع",
    descriptionEn: "In-app announcements from your committee and ROBO leadership.",
    descriptionAr: "إعلانات داخل المنصة من لجنتك وقيادة مجتمع روبو.",
  },
  {
    key: "securityAlerts",
    labelEn: "Account & Security Notices",
    labelAr: "تنبيهات الحساب والأمان",
    descriptionEn: "In-app notices for password changes, session revocations, and exports.",
    descriptionAr: "إشعارات داخل المنصة لتغيير كلمة المرور وإنهاء الجلسات وتصدير البيانات.",
  },
];

export function normalizeInAppNotificationPrefs(raw: unknown): InAppNotificationPreferences {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_IN_APP_NOTIFICATION_PREFS };
  }
  const obj = raw as Record<string, unknown>;
  const inAppSource =
    obj.inApp && typeof obj.inApp === "object" ? (obj.inApp as Record<string, unknown>) : obj;

  return {
    taskAssignments:
      typeof inAppSource.taskAssignments === "boolean"
        ? inAppSource.taskAssignments
        : DEFAULT_IN_APP_NOTIFICATION_PREFS.taskAssignments,
    pointsAwarded:
      typeof inAppSource.pointsAwarded === "boolean"
        ? inAppSource.pointsAwarded
        : DEFAULT_IN_APP_NOTIFICATION_PREFS.pointsAwarded,
    competitionUpdates:
      typeof inAppSource.competitionUpdates === "boolean"
        ? inAppSource.competitionUpdates
        : DEFAULT_IN_APP_NOTIFICATION_PREFS.competitionUpdates,
    securityAlerts:
      typeof inAppSource.securityAlerts === "boolean"
        ? inAppSource.securityAlerts
        : DEFAULT_IN_APP_NOTIFICATION_PREFS.securityAlerts,
    committeeAnnouncements:
      typeof inAppSource.committeeAnnouncements === "boolean"
        ? inAppSource.committeeAnnouncements
        : DEFAULT_IN_APP_NOTIFICATION_PREFS.committeeAnnouncements,
  };
}

export function filterInAppNotificationsByPrefs<T extends { category: InAppNotificationCategory }>(
  items: readonly T[],
  prefs: InAppNotificationPreferences,
): T[] {
  return items.filter((item) => prefs[item.category] !== false);
}
