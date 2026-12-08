export type SystemTemplateLanguage = "AR" | "EN";

export type SystemTemplateCategory =
  | "AUTHENTICATION"
  | "SECURITY"
  | "PASSWORD_RECOVERY"
  | "TASKS"
  | "EVENTS"
  | "COMPETITIONS"
  | "RECRUITMENT"
  | "MEMBERSHIP"
  | "LEADERSHIP"
  | "PERMISSIONS_AND_ACCESS"
  | "SYSTEM";

export interface SystemTelegramTemplateSeed {
  templateKey: string;
  eventKey: string;
  category: SystemTemplateCategory;
  language: SystemTemplateLanguage;
  title: string;
  body: string;
  supportedVariables: readonly string[];
  triggerModule: string;
  defaultEnabled: boolean;
  isTriggerActive: boolean;
}

/**
 * Centralized ROBO Telegram System Message Template Catalog (39 Templates).
 * Mandatory Rule: One Template = One Message = One Language (all initial seeds use language = AR).
 */
export const SYSTEM_TELEGRAM_TEMPLATES: readonly SystemTelegramTemplateSeed[] = [
  // =========================================================================
  // 1. AUTHENTICATION (6)
  // =========================================================================
  {
    templateKey: "AUTH_LOGIN_SUCCESS",
    eventKey: "auth.login.succeeded",
    category: "AUTHENTICATION",
    language: "AR",
    title: "تم تسجيل دخول جديد إلى حسابك",
    body: `مرحبًا {{user_name}}، تم تسجيل دخول ناجح إلى حسابك في ROBO باستخدام {{login_method}}.

عنوان IP: {{ip_address}}
الجهاز: {{device_name}}
المتصفح: {{browser_name}}
الوقت: {{timestamp}}

إذا لم تكن أنت من قام بهذا الدخول، يُرجى تأمين حسابك فورًا.`,
    supportedVariables: [
      "user_name",
      "login_method",
      "ip_address",
      "device_name",
      "browser_name",
      "timestamp",
    ],
    triggerModule: "auth",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "AUTH_TELEGRAM_LOGIN_SUCCESS",
    eventKey: "auth.telegram_login.succeeded",
    category: "AUTHENTICATION",
    language: "AR",
    title: "تسجيل دخول باستخدام Telegram",
    body: `مرحبًا {{user_name}}، تم تسجيل الدخول إلى حسابك في ROBO بنجاح باستخدام Telegram.

عنوان IP: {{ip_address}}
الجهاز: {{device_name}}
الوقت: {{timestamp}}

إذا لم تكن أنت من قام بهذا الإجراء، يُرجى تأمين حسابك.`,
    supportedVariables: ["user_name", "ip_address", "device_name", "timestamp"],
    triggerModule: "auth",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "AUTH_LOGOUT",
    eventKey: "auth.logout",
    category: "AUTHENTICATION",
    language: "AR",
    title: "تم تسجيل الخروج من حسابك",
    body: `مرحبًا {{user_name}}، تم تسجيل الخروج من حسابك في ROBO.

الجهاز: {{device_name}}
الوقت: {{timestamp}}`,
    supportedVariables: ["user_name", "device_name", "timestamp"],
    triggerModule: "auth",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "AUTH_LOGIN_FAILED",
    eventKey: "auth.login.failed",
    category: "AUTHENTICATION",
    language: "AR",
    title: "تنبيه أمني: محاولة تسجيل دخول فاشلة",
    body: `مرحبًا {{user_name}}، تم رصد محاولة تسجيل دخول غير ناجحة إلى حسابك في ROBO.

عنوان IP: {{ip_address}}
الجهاز: {{device_name}}
المتصفح: {{browser_name}}
عدد المحاولات المسجلة: {{attempt_count}}
الوقت: {{timestamp}}

إذا لم تكن أنت من حاول تسجيل الدخول، يُرجى مراجعة أمان حسابك.`,
    supportedVariables: [
      "user_name",
      "ip_address",
      "device_name",
      "browser_name",
      "attempt_count",
      "timestamp",
    ],
    triggerModule: "auth",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "AUTH_SESSION_REVOKED",
    eventKey: "auth.session.revoked",
    category: "AUTHENTICATION",
    language: "AR",
    title: "تم إنهاء إحدى جلسات حسابك",
    body: `مرحبًا {{user_name}}، تم إنهاء جلسة تسجيل الدخول الخاصة بالجهاز التالي:

الجهاز: {{device_name}}
الإجراء بواسطة: {{actor_name}}
الوقت: {{timestamp}}

إذا لم تكن على علم بهذا الإجراء، يُرجى مراجعة أمان حسابك.`,
    supportedVariables: ["user_name", "device_name", "actor_name", "timestamp"],
    triggerModule: "auth",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "AUTH_OTHER_SESSIONS_REVOKED",
    eventKey: "auth.other_sessions.revoked",
    category: "AUTHENTICATION",
    language: "AR",
    title: "تم تسجيل الخروج من الأجهزة الأخرى",
    body: `مرحبًا {{user_name}}، تم تسجيل الخروج من جميع جلسات ROBO الأخرى المرتبطة بحسابك.

عدد الجلسات التي تم إنهاؤها: {{revoked_sessions_count}}
الوقت: {{timestamp}}

ستظل جلستك الحالية نشطة إذا لم يتم إنهاؤها بشكل منفصل.`,
    supportedVariables: ["user_name", "revoked_sessions_count", "timestamp"],
    triggerModule: "account",
    defaultEnabled: true,
    isTriggerActive: true,
  },

  // =========================================================================
  // 2. PASSWORD RECOVERY & SECURITY (6)
  // =========================================================================
  {
    templateKey: "SECURITY_PASSWORD_RESET_REQUESTED",
    eventKey: "security.password.reset.requested",
    category: "PASSWORD_RECOVERY",
    language: "AR",
    title: "تم طلب استعادة كلمة المرور",
    body: `مرحبًا {{user_name}}، تم تسجيل طلب لاستعادة كلمة المرور الخاصة بحسابك في ROBO.

عنوان IP: {{ip_address}}
الوقت: {{timestamp}}

إذا لم تكن أنت من طلب استعادة كلمة المرور، يُرجى تأمين حسابك.`,
    supportedVariables: ["user_name", "timestamp", "ip_address"],
    triggerModule: "auth",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "SECURITY_PASSWORD_RESET_LINK",
    eventKey: "security.password.reset.link_issued",
    category: "PASSWORD_RECOVERY",
    language: "AR",
    title: "رابط استعادة كلمة المرور",
    body: `مرحبًا {{user_name}}، يمكنك استخدام الرابط التالي لاستعادة كلمة المرور الخاصة بحسابك في ROBO:

{{reset_url}}

صلاحية الرابط: {{expires_in_minutes}} دقيقة.

وقت إصدار الرابط: {{timestamp}}

إذا لم تكن أنت من طلب استعادة كلمة المرور، فلا تستخدم هذا الرابط وقم بتأمين حسابك.`,
    supportedVariables: ["user_name", "reset_url", "expires_in_minutes", "timestamp"],
    triggerModule: "auth",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "SECURITY_PASSWORD_CHANGED",
    eventKey: "security.password.changed",
    category: "SECURITY",
    language: "AR",
    title: "تم تغيير كلمة المرور بنجاح",
    body: `مرحبًا {{user_name}}، تم تغيير كلمة المرور الخاصة بحسابك في ROBO بنجاح.

عنوان IP: {{ip_address}}
الجهاز: {{device_name}}
الوقت: {{timestamp}}

إذا لم تكن أنت من قام بهذا التغيير، يُرجى تأمين حسابك فورًا.`,
    supportedVariables: ["user_name", "timestamp", "ip_address", "device_name"],
    triggerModule: "auth",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "SECURITY_ADMIN_PASSWORD_RESET",
    eventKey: "security.admin_password_reset",
    category: "SECURITY",
    language: "AR",
    title: "إجراء استعادة كلمة المرور",
    body: `مرحبًا {{user_name}}، قام المسؤول {{admin_name}} ببدء إجراء استعادة كلمة المرور لحسابك في ROBO.

الوقت: {{timestamp}}

اتبع رابط الاستعادة الآمن المرسل إليك لإكمال الإجراء.`,
    supportedVariables: ["user_name", "admin_name", "timestamp"],
    triggerModule: "admin",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "SECURITY_FORCE_PASSWORD_RESET",
    eventKey: "security.force_password_reset.enabled",
    category: "SECURITY",
    language: "AR",
    title: "مطلوب تحديث كلمة المرور",
    body: `مرحبًا {{user_name}}، تم تفعيل شرط تحديث كلمة المرور لحسابك في ROBO بواسطة المسؤول {{admin_name}}.

سيُطلب منك تغيير كلمة المرور عند تسجيل الدخول القادم.

الوقت: {{timestamp}}`,
    supportedVariables: ["user_name", "admin_name", "timestamp"],
    triggerModule: "admin",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "SECURITY_REPEATED_FAILED_LOGINS",
    eventKey: "security.repeated_failed_logins",
    category: "SECURITY",
    language: "AR",
    title: "تحذير أمني: محاولات دخول متكررة",
    body: `مرحبًا {{user_name}}، تم رصد عدد من محاولات تسجيل الدخول غير الناجحة إلى حسابك في ROBO.

عدد المحاولات: {{attempt_count}}
عنوان IP: {{ip_address}}
الجهاز: {{device_name}}
الوقت: {{timestamp}}

إذا لم تكن هذه المحاولات خاصة بك، يُرجى مراجعة أمان حسابك.`,
    supportedVariables: ["user_name", "attempt_count", "ip_address", "device_name", "timestamp"],
    triggerModule: "auth",
    defaultEnabled: true,
    isTriggerActive: true,
  },

  // =========================================================================
  // 3. TASKS (5)
  // =========================================================================
  {
    templateKey: "TASK_ASSIGNED",
    eventKey: "task.assigned",
    category: "TASKS",
    language: "AR",
    title: "تم تعيين مهمة جديدة لك",
    body: `مرحبًا {{user_name}}، تم تعيين مهمة جديدة لك في ROBO.

اسم المهمة: {{task_title}}
التفاصيل: {{task_description}}
تم التعيين بواسطة: {{assigned_by}}
الموعد النهائي: {{due_date}}

يمكنك مراجعة المهمة من هنا:
{{task_url}}`,
    supportedVariables: [
      "user_name",
      "task_title",
      "task_description",
      "assigned_by",
      "due_date",
      "task_url",
    ],
    triggerModule: "tasks",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "TASK_UPDATED",
    eventKey: "task.updated",
    category: "TASKS",
    language: "AR",
    title: "تم تحديث إحدى مهامك",
    body: `مرحبًا {{user_name}}، تم تحديث المهمة التالية:

المهمة: {{task_title}}
تم التحديث بواسطة: {{changed_by}}
تفاصيل التحديث: {{change_summary}}
الوقت: {{timestamp}}

لمراجعة المهمة:
{{task_url}}`,
    supportedVariables: [
      "user_name",
      "task_title",
      "changed_by",
      "change_summary",
      "task_url",
      "timestamp",
    ],
    triggerModule: "tasks",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "TASK_DUE_SOON",
    eventKey: "task.due_soon",
    category: "TASKS",
    language: "AR",
    title: "تذكير: اقترب موعد تسليم المهمة",
    body: `مرحبًا {{user_name}}، نذكرك بأن موعد تسليم المهمة التالية يقترب:

المهمة: {{task_title}}
موعد التسليم: {{due_date}}
الوقت المتبقي: {{remaining_time}}

راجع تفاصيل المهمة:
{{task_url}}`,
    supportedVariables: ["user_name", "task_title", "due_date", "remaining_time", "task_url"],
    triggerModule: "tasks",
    defaultEnabled: true,
    isTriggerActive: false, // Reserved for scheduled reminder worker
  },
  {
    templateKey: "TASK_OVERDUE",
    eventKey: "task.overdue",
    category: "TASKS",
    language: "AR",
    title: "تنبيه: تجاوزت المهمة موعد التسليم",
    body: `مرحبًا {{user_name}}، لم يتم إكمال المهمة التالية قبل موعد التسليم المحدد:

المهمة: {{task_title}}
موعد التسليم: {{due_date}}

يُرجى مراجعة المهمة وتحديث حالتها:
{{task_url}}`,
    supportedVariables: ["user_name", "task_title", "due_date", "task_url"],
    triggerModule: "tasks",
    defaultEnabled: true,
    isTriggerActive: false, // Reserved for scheduled reminder worker
  },
  {
    templateKey: "TASK_COMPLETED",
    eventKey: "task.completed",
    category: "TASKS",
    language: "AR",
    title: "تم إكمال المهمة",
    body: `تم إكمال المهمة التالية بنجاح:

المهمة: {{task_title}}
العضو: {{member_name}}
وقت الإكمال: {{completed_at}}

يمكنك مراجعة التفاصيل:
{{task_url}}`,
    supportedVariables: ["task_title", "member_name", "completed_at", "task_url"],
    triggerModule: "tasks",
    defaultEnabled: true,
    isTriggerActive: true,
  },

  // =========================================================================
  // 4. EVENTS & COMPETITIONS (5)
  // =========================================================================
  {
    templateKey: "EVENT_PUBLISHED",
    eventKey: "event.published",
    category: "EVENTS",
    language: "AR",
    title: "تم الإعلان عن فعالية جديدة",
    body: `تم نشر فعالية جديدة في ROBO:

اسم الفعالية: {{event_name}}
التاريخ: {{event_date}}
المكان: {{event_location}}

للاطلاع على التفاصيل:
{{event_url}}`,
    supportedVariables: ["event_name", "event_date", "event_location", "event_url"],
    triggerModule: "events",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "EVENT_UPDATED",
    eventKey: "event.updated",
    category: "EVENTS",
    language: "AR",
    title: "تم تحديث تفاصيل فعالية",
    body: `تم تحديث بعض التفاصيل الخاصة بفعالية:

{{event_name}}

تفاصيل التحديث:
{{change_summary}}

للاطلاع على التفاصيل:
{{event_url}}`,
    supportedVariables: ["event_name", "change_summary", "event_url"],
    triggerModule: "events",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "EVENT_REMINDER",
    eventKey: "event.reminder",
    category: "EVENTS",
    language: "AR",
    title: "تذكير بموعد الفعالية",
    body: `نذكركم باقتراب موعد الفعالية التالية:

اسم الفعالية: {{event_name}}
التاريخ: {{event_date}}
المكان: {{event_location}}

للاطلاع على التفاصيل:
{{event_url}}`,
    supportedVariables: ["event_name", "event_date", "event_location", "event_url"],
    triggerModule: "events",
    defaultEnabled: true,
    isTriggerActive: false, // Reserved for scheduled event reminder
  },
  {
    templateKey: "COMPETITION_PUBLISHED",
    eventKey: "competition.published",
    category: "COMPETITIONS",
    language: "AR",
    title: "تم الإعلان عن مسابقة جديدة",
    body: `تم الإعلان عن مسابقة جديدة في ROBO:

اسم المسابقة: {{competition_name}}
آخر موعد للتقديم: {{competition_deadline}}

للاطلاع على التفاصيل:
{{competition_url}}`,
    supportedVariables: ["competition_name", "competition_deadline", "competition_url"],
    triggerModule: "competitions",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "COMPETITION_UPDATED",
    eventKey: "competition.updated",
    category: "COMPETITIONS",
    language: "AR",
    title: "تم تحديث تفاصيل مسابقة",
    body: `تم تحديث تفاصيل المسابقة التالية:

{{competition_name}}

تفاصيل التحديث:
{{change_summary}}

للاطلاع على التفاصيل:
{{competition_url}}`,
    supportedVariables: ["competition_name", "change_summary", "competition_url"],
    triggerModule: "competitions",
    defaultEnabled: true,
    isTriggerActive: true,
  },

  // =========================================================================
  // 5. RECRUITMENT & JOIN ROBO (5)
  // =========================================================================
  {
    templateKey: "RECRUITMENT_APPLICATION_RECEIVED",
    eventKey: "recruitment.application.received",
    category: "RECRUITMENT",
    language: "AR",
    title: "تم استلام طلب تقديم جديد",
    body: `تم استلام طلب تقديم جديد للانضمام إلى ROBO.

اسم المتقدم: {{applicant_name}}
اللجنة المطلوبة: {{committee_preference}}
رقم الطلب: {{application_id}}
تاريخ التقديم: {{submitted_at}}

لمراجعة الطلب:
{{application_url}}`,
    supportedVariables: [
      "application_id",
      "applicant_name",
      "committee_preference",
      "submitted_at",
      "application_url",
    ],
    triggerModule: "recruitment",
    defaultEnabled: false, // Disabled by default — milestone aggregation is default
    isTriggerActive: true,
  },
  {
    templateKey: "RECRUITMENT_APPLICATION_MILESTONE",
    eventKey: "recruitment.application.milestone",
    category: "RECRUITMENT",
    language: "AR",
    title: "تحديث طلبات التقديم في ROBO",
    body: `تحديث جديد لطلبات الانضمام إلى ROBO.

إجمالي الطلبات المستلمة: {{total_applications}}
الطلبات الجديدة منذ آخر إشعار: {{new_applications_count}}
عدد المرحلة: {{milestone_number}}

الحملة: {{campaign_name}}

لمراجعة الطلبات:
{{recruitment_dashboard_url}}

الوقت: {{timestamp}}`,
    supportedVariables: [
      "total_applications",
      "new_applications_count",
      "milestone_number",
      "campaign_name",
      "recruitment_dashboard_url",
      "timestamp",
    ],
    triggerModule: "recruitment",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "RECRUITMENT_APPLICATION_ACCEPTED",
    eventKey: "recruitment.application.accepted",
    category: "RECRUITMENT",
    language: "AR",
    title: "تهانينا! تم قبول طلب انضمامك إلى ROBO",
    body: `مرحبًا {{applicant_name}}، يسعدنا إبلاغك بأنه تم قبول طلب انضمامك إلى مجتمع ROBO.

الحملة: {{campaign_name}}
اللجنة: {{committee_name}}
تاريخ القرار: {{decision_date}}

الخطوات التالية:
{{next_steps}}

نتمنى لك تجربة مميزة معنا في ROBO!`,
    supportedVariables: [
      "applicant_name",
      "campaign_name",
      "committee_name",
      "decision_date",
      "next_steps",
    ],
    triggerModule: "recruitment",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "RECRUITMENT_APPLICATION_REJECTED",
    eventKey: "recruitment.application.rejected",
    category: "RECRUITMENT",
    language: "AR",
    title: "تحديث بخصوص طلب انضمامك إلى ROBO",
    body: `مرحبًا {{applicant_name}}، نشكرك على اهتمامك بالانضمام إلى مجتمع ROBO وعلى الوقت الذي خصصته للتقديم.

بعد مراجعة طلبك، نأسف لإبلاغك بأنه لم يتم اختيار طلبك في هذه المرحلة.

الحملة: {{campaign_name}}
تاريخ القرار: {{decision_date}}

نتمنى لك التوفيق والنجاح في خطواتك القادمة.`,
    supportedVariables: ["applicant_name", "campaign_name", "decision_date"],
    triggerModule: "recruitment",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "RECRUITMENT_APPLICATION_UNDER_REVIEW",
    eventKey: "recruitment.application.under_review",
    category: "RECRUITMENT",
    language: "AR",
    title: "طلب انضمامك قيد المراجعة",
    body: `مرحبًا {{applicant_name}}، نود إبلاغك بأن طلب انضمامك إلى ROBO قيد المراجعة حاليًا.

الحملة: {{campaign_name}}
الوقت: {{timestamp}}

سنرسل إليك تحديثًا عند وجود قرار جديد.`,
    supportedVariables: ["applicant_name", "campaign_name", "timestamp"],
    triggerModule: "recruitment",
    defaultEnabled: true,
    isTriggerActive: true,
  },

  // =========================================================================
  // 6. MEMBERSHIP & COMMITTEES (3)
  // =========================================================================
  {
    templateKey: "MEMBERSHIP_COMMITTEE_ASSIGNED",
    eventKey: "membership.committee.assigned",
    category: "MEMBERSHIP",
    language: "AR",
    title: "تم تعيينك في لجنة جديدة",
    body: `مرحبًا {{user_name}}، تم تعيينك ضمن لجنة {{committee_name}} في مجتمع ROBO.

تم التعيين بواسطة: {{assigned_by}}
التاريخ: {{timestamp}}

نتمنى لك التوفيق في رحلتك معنا.`,
    supportedVariables: ["user_name", "committee_name", "assigned_by", "timestamp"],
    triggerModule: "members",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "MEMBERSHIP_COMMITTEE_CHANGED",
    eventKey: "membership.committee.changed",
    category: "MEMBERSHIP",
    language: "AR",
    title: "تم تحديث عضويتك في اللجان",
    body: `مرحبًا {{user_name}}، تم تحديث اللجنة المرتبط بها حسابك في ROBO.

اللجنة السابقة: {{old_committee}}
اللجنة الجديدة: {{new_committee}}
تم التحديث بواسطة: {{changed_by}}
التاريخ: {{timestamp}}`,
    supportedVariables: ["user_name", "old_committee", "new_committee", "changed_by", "timestamp"],
    triggerModule: "members",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "MEMBERSHIP_STATUS_CHANGED",
    eventKey: "membership.status.changed",
    category: "MEMBERSHIP",
    language: "AR",
    title: "تم تحديث حالة عضويتك",
    body: `مرحبًا {{user_name}}، تم تحديث حالة عضويتك في مجتمع ROBO.

الحالة السابقة: {{old_status}}
الحالة الجديدة: {{new_status}}
تم التحديث بواسطة: {{changed_by}}
التاريخ: {{timestamp}}

للاستفسار، يمكنك التواصل مع إدارة المجتمع.`,
    supportedVariables: ["user_name", "old_status", "new_status", "changed_by", "timestamp"],
    triggerModule: "members",
    defaultEnabled: true,
    isTriggerActive: true,
  },

  // =========================================================================
  // 7. LEADERSHIP (3)
  // =========================================================================
  {
    templateKey: "LEADERSHIP_ASSIGNMENT_GRANTED",
    eventKey: "leadership.assignment.granted",
    category: "LEADERSHIP",
    language: "AR",
    title: "تهانينا! تم تعيينك في منصب قيادي",
    body: `مرحبًا {{user_name}}، نهنئك على تعيينك في منصب {{leadership_position}} في مجتمع ROBO.

اللجنة: {{committee_name}}
تم التعيين بواسطة: {{assigned_by}}
التاريخ: {{timestamp}}

نتمنى لك التوفيق والنجاح في مسؤولياتك الجديدة.`,
    supportedVariables: [
      "user_name",
      "leadership_position",
      "committee_name",
      "assigned_by",
      "timestamp",
    ],
    triggerModule: "leadership",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "LEADERSHIP_ASSIGNMENT_CHANGED",
    eventKey: "leadership.assignment.changed",
    category: "LEADERSHIP",
    language: "AR",
    title: "تم تحديث منصبك القيادي",
    body: `مرحبًا {{user_name}}، تم تحديث تعيينك القيادي في مجتمع ROBO.

المنصب السابق: {{old_position}}
المنصب الجديد: {{new_position}}
اللجنة: {{committee_name}}
تم التحديث بواسطة: {{changed_by}}
التاريخ: {{timestamp}}`,
    supportedVariables: [
      "user_name",
      "old_position",
      "new_position",
      "committee_name",
      "changed_by",
      "timestamp",
    ],
    triggerModule: "leadership",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "LEADERSHIP_ASSIGNMENT_REMOVED",
    eventKey: "leadership.assignment.removed",
    category: "LEADERSHIP",
    language: "AR",
    title: "تم إنهاء تكليفك القيادي",
    body: `مرحبًا {{user_name}}، نود إبلاغك بأنه تم إنهاء تكليفك في المنصب القيادي التالي:

المنصب: {{previous_position}}
اللجنة: {{committee_name}}
تم الإجراء بواسطة: {{changed_by}}
التاريخ: {{timestamp}}

نشكر لك جهودك ومساهمتك في ROBO.`,
    supportedVariables: [
      "user_name",
      "previous_position",
      "committee_name",
      "changed_by",
      "timestamp",
    ],
    triggerModule: "leadership",
    defaultEnabled: true,
    isTriggerActive: true,
  },

  // =========================================================================
  // 8. PERMISSIONS & EXTERNAL ACCESS (6)
  // =========================================================================
  {
    templateKey: "SECURITY_EXTERNAL_PERMISSION_GRANTED",
    eventKey: "security.external_permission.granted",
    category: "PERMISSIONS_AND_ACCESS",
    language: "AR",
    title: "تم منح صلاحية إضافية لمستخدم",
    body: `تم إنشاء صلاحية إضافية في نظام ROBO.

المسؤول المنفذ: {{actor_name}}
المستخدم المستفيد: {{target_user_name}}
الصلاحية: {{permission_name}}
القسم: {{permission_module}}
نوع الصلاحية: {{override_type}}
النطاق: {{scope}}
التاريخ: {{timestamp}}`,
    supportedVariables: [
      "actor_name",
      "target_user_name",
      "permission_name",
      "permission_module",
      "override_type",
      "scope",
      "timestamp",
    ],
    triggerModule: "rbac",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "SECURITY_EXTERNAL_PERMISSION_DENIED",
    eventKey: "security.external_permission.denied",
    category: "PERMISSIONS_AND_ACCESS",
    language: "AR",
    title: "تم تسجيل منع صلاحية لمستخدم",
    body: `تم تسجيل منع صلاحية ضمن نظام ROBO.

المسؤول المنفذ: {{actor_name}}
المستخدم المتأثر: {{target_user_name}}
الصلاحية: {{permission_name}}
القسم: {{permission_module}}
النطاق: {{scope}}
التاريخ: {{timestamp}}`,
    supportedVariables: [
      "actor_name",
      "target_user_name",
      "permission_name",
      "permission_module",
      "scope",
      "timestamp",
    ],
    triggerModule: "rbac",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "SECURITY_EXTERNAL_PERMISSION_MODIFIED",
    eventKey: "security.external_permission.modified",
    category: "PERMISSIONS_AND_ACCESS",
    language: "AR",
    title: "تم تعديل صلاحية مستخدم",
    body: `تم تعديل صلاحية مرتبطة بأحد حسابات ROBO.

المسؤول المنفذ: {{actor_name}}
المستخدم المتأثر: {{target_user_name}}
الصلاحية: {{permission_name}}
القيمة السابقة: {{old_value}}
القيمة الجديدة: {{new_value}}
النطاق: {{scope}}
التاريخ: {{timestamp}}`,
    supportedVariables: [
      "actor_name",
      "target_user_name",
      "permission_name",
      "old_value",
      "new_value",
      "scope",
      "timestamp",
    ],
    triggerModule: "rbac",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "SECURITY_EXTERNAL_PERMISSION_REVOKED",
    eventKey: "security.external_permission.revoked",
    category: "PERMISSIONS_AND_ACCESS",
    language: "AR",
    title: "تم إلغاء صلاحية إضافية",
    body: `تم إلغاء صلاحية إضافية من حساب في ROBO.

المسؤول المنفذ: {{actor_name}}
المستخدم المتأثر: {{target_user_name}}
الصلاحية الملغاة: {{permission_name}}
القسم: {{permission_module}}
التاريخ: {{timestamp}}`,
    supportedVariables: [
      "actor_name",
      "target_user_name",
      "permission_name",
      "permission_module",
      "timestamp",
    ],
    triggerModule: "rbac",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "SECURITY_SYSTEM_ROLE_CHANGED",
    eventKey: "security.system_role.changed",
    category: "PERMISSIONS_AND_ACCESS",
    language: "AR",
    title: "تم تحديث الدور الأساسي للحساب",
    body: `تم تغيير الدور الأساسي لأحد حسابات ROBO.

المسؤول المنفذ: {{actor_name}}
المستخدم: {{target_user_name}}
الدور السابق: {{old_role}}
الدور الجديد: {{new_role}}
التاريخ: {{timestamp}}`,
    supportedVariables: ["actor_name", "target_user_name", "old_role", "new_role", "timestamp"],
    triggerModule: "rbac",
    defaultEnabled: true,
    isTriggerActive: true,
  },
  {
    templateKey: "SECURITY_FUNCTIONAL_ROLE_CHANGED",
    eventKey: "security.functional_role.changed",
    category: "PERMISSIONS_AND_ACCESS",
    language: "AR",
    title: "تم تحديث دورك داخل ROBO",
    body: `تم تحديث الدور الوظيفي المرتبط بحسابك في مجتمع ROBO.

المستخدم: {{target_user_name}}
الدور السابق: {{old_role}}
الدور الجديد: {{new_role}}
اللجنة: {{committee_name}}
المسؤول المنفذ: {{actor_name}}
التاريخ: {{timestamp}}`,
    supportedVariables: [
      "actor_name",
      "target_user_name",
      "old_role",
      "new_role",
      "committee_name",
      "timestamp",
    ],
    triggerModule: "rbac",
    defaultEnabled: true,
    isTriggerActive: true,
  },
];
