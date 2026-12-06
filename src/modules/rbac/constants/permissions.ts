export type PermissionAction =
  "view" | "create" | "update" | "delete" | "approve" | "reject" | "manage" | "export";

export type PermissionScope = "own" | "assigned_committee" | "all_committees" | "platform";

export const ROLE_KEYS = {
  SYSTEM_ADMIN: "SYSTEM_ADMIN",
  ADMIN: "ADMIN",
  MEMBER: "MEMBER",
} as const;

export type RoleKey = (typeof ROLE_KEYS)[keyof typeof ROLE_KEYS];

export interface PermissionDefinition {
  key: string;
  module: string;
  resource: string;
  action: PermissionAction;
  scope: PermissionScope;
  descriptionEn: string;
  descriptionAr: string;
}

export const PERMISSIONS = {
  ADMIN_DASHBOARD_VIEW: "admin:dashboard:view:platform",
  AUTH_ACCOUNT_ACTIVATE: "auth:account:activate:platform",
  AUTH_ACCOUNT_SUSPEND: "auth:account:suspend:platform",
  AUTH_RECOVERY_APPROVE: "auth:recovery:approve:platform",
  RBAC_ROLES_VIEW: "rbac:roles:view:platform",
  RBAC_ROLES_MANAGE: "rbac:roles:manage:platform",
  AUDIT_LOGS_VIEW: "audit:logs:view:platform",
  SETTINGS_SYSTEM_VIEW: "settings:system:view:platform",
  SETTINGS_SYSTEM_MANAGE: "settings:system:manage:platform",
  MEMBERS_PROFILE_VIEW_OWN: "members:profile:view:own",
  MEMBERS_PROFILE_VIEW_COMMITTEE: "members:profile:view:assigned_committee",
  MEMBERS_PROFILE_VIEW_ALL: "members:profile:view:all_committees",
  MEMBERS_RECORD_CREATE: "members:record:create:platform",
  MEMBERS_RECORD_UPDATE: "members:record:update:platform",
  COMMITTEES_RECORD_VIEW_ALL: "committees:record:view:all_committees",
  COMMITTEES_RECORD_MANAGE: "committees:record:manage:platform",
  LEADERSHIP_ASSIGNMENT_MANAGE: "leadership:assignment:manage:platform",
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const PERMISSION_CATALOG: readonly PermissionDefinition[] = [
  {
    key: PERMISSIONS.ADMIN_DASHBOARD_VIEW,
    module: "admin",
    resource: "dashboard",
    action: "view",
    scope: "platform",
    descriptionEn: "Access the Admin Control Center overview dashboard.",
    descriptionAr: "الوصول إلى لوحة التحكم الإدارية الرئيسية.",
  },
  {
    key: PERMISSIONS.AUTH_ACCOUNT_ACTIVATE,
    module: "auth",
    resource: "account",
    action: "approve",
    scope: "platform",
    descriptionEn: "Issue account activation links and activate user accounts.",
    descriptionAr: "إصدار روابط تفعيل الحسابات وتفعيل حسابات المستخدمين.",
  },
  {
    key: PERMISSIONS.AUTH_ACCOUNT_SUSPEND,
    module: "auth",
    resource: "account",
    action: "manage",
    scope: "platform",
    descriptionEn: "Suspend, disable, or reactivate user accounts.",
    descriptionAr: "تعليق أو تعطيل أو إعادة تفعيل حسابات المستخدمين.",
  },
  {
    key: PERMISSIONS.AUTH_RECOVERY_APPROVE,
    module: "auth",
    resource: "recovery",
    action: "approve",
    scope: "platform",
    descriptionEn: "Approve password recovery requests and issue single-use reset links.",
    descriptionAr: "اعتماد طلبات استعادة كلمة المرور وإصدار روابط إعادة تعيين لمرة واحدة.",
  },
  {
    key: PERMISSIONS.RBAC_ROLES_VIEW,
    module: "rbac",
    resource: "roles",
    action: "view",
    scope: "platform",
    descriptionEn: "Inspect platform roles, permissions, and role assignments.",
    descriptionAr: "استعراض الأدوار والصلاحيات وتعييناتها على المنصة.",
  },
  {
    key: PERMISSIONS.RBAC_ROLES_MANAGE,
    module: "rbac",
    resource: "roles",
    action: "manage",
    scope: "platform",
    descriptionEn: "Modify role-permission assignments and platform access policies.",
    descriptionAr: "تعديل صلاحيات الأدوار وسياسات الوصول على المنصة.",
  },
  {
    key: PERMISSIONS.AUDIT_LOGS_VIEW,
    module: "audit",
    resource: "logs",
    action: "view",
    scope: "platform",
    descriptionEn: "View immutable security and administrative audit logs.",
    descriptionAr: "عرض سجلات التدقيق الأمني والإداري غير القابلة للتعديل.",
  },
  {
    key: PERMISSIONS.SETTINGS_SYSTEM_VIEW,
    module: "settings",
    resource: "system",
    action: "view",
    scope: "platform",
    descriptionEn: "View platform system and security settings.",
    descriptionAr: "عرض إعدادات النظام والأمان للمنصة.",
  },
  {
    key: PERMISSIONS.SETTINGS_SYSTEM_MANAGE,
    module: "settings",
    resource: "system",
    action: "manage",
    scope: "platform",
    descriptionEn: "Modify platform system and security settings.",
    descriptionAr: "تعديل إعدادات النظام والأمان للمنصة.",
  },
  {
    key: PERMISSIONS.MEMBERS_PROFILE_VIEW_OWN,
    module: "members",
    resource: "profile",
    action: "view",
    scope: "own",
    descriptionEn: "View own private member profile and account security settings.",
    descriptionAr: "عرض الملف الشخصي الخاص وإعدادات أمان الحساب.",
  },
  {
    key: PERMISSIONS.MEMBERS_PROFILE_VIEW_COMMITTEE,
    module: "members",
    resource: "profile",
    action: "view",
    scope: "assigned_committee",
    descriptionEn: "View member profiles within the user's assigned committee.",
    descriptionAr: "عرض ملفات الأعضاء ضمن اللجنة المعيّنة للمستخدم.",
  },
  {
    key: PERMISSIONS.MEMBERS_PROFILE_VIEW_ALL,
    module: "members",
    resource: "profile",
    action: "view",
    scope: "all_committees",
    descriptionEn: "View member profiles across all ROBO committees.",
    descriptionAr: "عرض ملفات الأعضاء عبر جميع لجان روبو.",
  },
  {
    key: PERMISSIONS.MEMBERS_RECORD_CREATE,
    module: "members",
    resource: "record",
    action: "create",
    scope: "platform",
    descriptionEn: "Create new member records in the platform.",
    descriptionAr: "إنشاء سجلات أعضاء جدد في المنصة.",
  },
  {
    key: PERMISSIONS.MEMBERS_RECORD_UPDATE,
    module: "members",
    resource: "record",
    action: "update",
    scope: "platform",
    descriptionEn: "Update member records, committee assignments, and membership status.",
    descriptionAr: "تحديث بيانات الأعضاء وتعيينات اللجان وحالة العضوية.",
  },
  {
    key: PERMISSIONS.COMMITTEES_RECORD_VIEW_ALL,
    module: "committees",
    resource: "record",
    action: "view",
    scope: "all_committees",
    descriptionEn: "View internal details for all seven ROBO committees.",
    descriptionAr: "عرض التفاصيل الداخلية لجميع لجان روبو السبع.",
  },
  {
    key: PERMISSIONS.COMMITTEES_RECORD_MANAGE,
    module: "committees",
    resource: "record",
    action: "manage",
    scope: "platform",
    descriptionEn: "Manage ROBO committee records and active committee rosters.",
    descriptionAr: "إدارة سجلات لجان روبو وقوائم أعضائها.",
  },
  {
    key: PERMISSIONS.LEADERSHIP_ASSIGNMENT_MANAGE,
    module: "leadership",
    resource: "assignment",
    action: "manage",
    scope: "platform",
    descriptionEn: "Assign, update, and end Board and Committee leadership assignments.",
    descriptionAr: "تعيين وتحديث وإنهاء مهام قيادة مجلس الإدارة واللجان.",
  },
] as const;

export interface RoleDefinition {
  key: RoleKey;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  isSystem: boolean;
  defaultPermissions: readonly PermissionKey[];
}

export const ROLE_CATALOG: readonly RoleDefinition[] = [
  {
    key: ROLE_KEYS.SYSTEM_ADMIN,
    nameEn: "System Administrator",
    nameAr: "مدير النظام",
    descriptionEn:
      "Full technical administration privileges including RBAC governance, system settings, and security audit oversight. Separate from organizational leadership.",
    descriptionAr:
      "صلاحيات الإدارة التقنية الكاملة بما يشمل إدارة الأدوار والصلاحيات وإعدادات النظام وسجلات التدقيق الأمني. منفصل عن المناصب القيادية التنظيمية.",
    isSystem: true,
    defaultPermissions: Object.values(PERMISSIONS),
  },
  {
    key: ROLE_KEYS.ADMIN,
    nameEn: "Administrator",
    nameAr: "مشرف إداري",
    descriptionEn:
      "Operational administration for accounts, recovery assistance, members, committees, and leadership without unrestricted system/RBAC escalation.",
    descriptionAr:
      "إدارة تشغيلية للحسابات واستعادة كلمات المرور والأعضاء واللجان والقيادة دون صلاحيات تعديل إعدادات النظام أو تصعيد صلاحيات مدير النظام.",
    isSystem: true,
    defaultPermissions: [
      PERMISSIONS.ADMIN_DASHBOARD_VIEW,
      PERMISSIONS.AUTH_ACCOUNT_ACTIVATE,
      PERMISSIONS.AUTH_ACCOUNT_SUSPEND,
      PERMISSIONS.AUTH_RECOVERY_APPROVE,
      PERMISSIONS.RBAC_ROLES_VIEW,
      PERMISSIONS.AUDIT_LOGS_VIEW,
      PERMISSIONS.SETTINGS_SYSTEM_VIEW,
      PERMISSIONS.MEMBERS_PROFILE_VIEW_OWN,
      PERMISSIONS.MEMBERS_PROFILE_VIEW_ALL,
      PERMISSIONS.MEMBERS_RECORD_CREATE,
      PERMISSIONS.MEMBERS_RECORD_UPDATE,
      PERMISSIONS.COMMITTEES_RECORD_VIEW_ALL,
      PERMISSIONS.COMMITTEES_RECORD_MANAGE,
      PERMISSIONS.LEADERSHIP_ASSIGNMENT_MANAGE,
    ],
  },
  {
    key: ROLE_KEYS.MEMBER,
    nameEn: "Member",
    nameAr: "عضو",
    descriptionEn:
      "Standard authenticated ROBO member with access to their own profile and account security.",
    descriptionAr: "عضو مصادق عليه في مجتمع روبو مع صلاحية الوصول لملفه الشخصي وأمان حسابه.",
    isSystem: true,
    defaultPermissions: [PERMISSIONS.MEMBERS_PROFILE_VIEW_OWN],
  },
] as const;
