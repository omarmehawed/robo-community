"use client";

import {
  Activity,
  Check,
  Copy,
  KeyRound,
  Lock,
  RefreshCw,
  Shield,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { useActionState, useState } from "react";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  ACADEMIC_YEAR_OPTIONS,
  adminRevokeUserSessionAction,
  adminSetForcePasswordResetAction,
  adminTriggerPasswordResetAction,
  assignUserFunctionalRoleAction,
  FACULTIES_AND_DEPARTMENTS,
  getDepartmentsForFaculty,
  updateAdminUserProfileAction,
  type AdminUserActionState,
} from "@/modules/admin";
import { type UserAdminDetailTabs } from "@/modules/admin-server";
import {
  AddExternalOverrideDialog,
  ChangeSystemRoleForm,
  RevokeOverrideButton,
} from "./user-rbac-forms";

const INITIAL_STATE: AdminUserActionState = { status: "idle" };

interface UserDetailTabsProps {
  locale: Locale;
  actorUserId: string;
  isActorSuperAdmin: boolean;
  data: UserAdminDetailTabs;
}

export function UserDetailTabs({
  locale,
  actorUserId,
  isActorSuperAdmin,
  data,
}: UserDetailTabsProps) {
  const isAr = locale === "ar";
  const { profile, authorization, functionalRoles, security, auditTrail } = data;
  const isTargetSuperAdmin = profile.systemRole === "SUPER_ADMIN";
  const isSelf = profile.id === actorUserId;
  const [selectedFaculty, setSelectedFaculty] = useState(profile.faculty ?? "");
  const [selectedDepartment, setSelectedDepartment] = useState(profile.department ?? "");
  const availableDepartments = getDepartmentsForFaculty(selectedFaculty);

  const [profileState, profileAction, profilePending] = useActionState(
    updateAdminUserProfileAction,
    INITIAL_STATE,
  );
  const [roleState, roleAction, rolePending] = useActionState(
    assignUserFunctionalRoleAction,
    INITIAL_STATE,
  );
  const [resetState, resetAction, resetPending] = useActionState(
    adminTriggerPasswordResetAction,
    INITIAL_STATE,
  );
  const [forceState, forceAction, forcePending] = useActionState(
    adminSetForcePasswordResetAction,
    INITIAL_STATE,
  );
  const [sessionState, sessionAction, sessionPending] = useActionState(
    adminRevokeUserSessionAction,
    INITIAL_STATE,
  );

  const [selectedRoleKey, setSelectedRoleKey] = useState<string>(profile.functionalRole ?? "");
  const [copiedReset, setCopiedReset] = useState(false);

  const selectedRoleDef = functionalRoles.find((r) => r.key === selectedRoleKey);

  const fullResetUrl =
    resetState.generatedLinkPath && typeof window !== "undefined"
      ? `${window.location.origin}${resetState.generatedLinkPath}`
      : (resetState.generatedLinkPath ?? "");

  async function copyResetUrl(text: string) {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopiedReset(true);
    setTimeout(() => setCopiedReset(false), 2000);
  }

  return (
    <Tabs defaultValue="profile" className="flex flex-col gap-6">
      <TabsList className="w-full justify-start overflow-x-auto">
        <TabsTrigger value="profile" className="gap-1.5">
          <UserIcon className="h-4 w-4" aria-hidden="true" />
          {isAr ? "الملف الشخصي" : "Profile"}
        </TabsTrigger>
        <TabsTrigger value="roles" className="gap-1.5">
          <Shield className="h-4 w-4" aria-hidden="true" />
          {isAr ? "الأدوار والصلاحيات" : "Roles & Access"}
        </TabsTrigger>
        <TabsTrigger value="security" className="gap-1.5">
          <Lock className="h-4 w-4" aria-hidden="true" />
          {isAr ? "الأمان والجلسات" : "Security"}
        </TabsTrigger>
        <TabsTrigger value="activity" className="gap-1.5">
          <Activity className="h-4 w-4" aria-hidden="true" />
          {isAr ? "النشاط وسجل التدقيق" : "Activity & Audit"}
        </TabsTrigger>
      </TabsList>

      {/* TAB 1: PROFILE */}
      <TabsContent value="profile" className="flex flex-col gap-6">
        {profileState.status !== "idle" && profileState.message ? (
          <Alert variant={profileState.status === "success" ? "success" : "danger"}>
            {profileState.message}
          </Alert>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">
                {isAr ? "بيانات الحساب والملف الشخصي" : "Account & Profile Information"}
              </CardTitle>
              <CardDescription>
                {isAr
                  ? "البريد الإلكتروني للقراءة فقط ولا يتم تعديله من لوحة الإدارة."
                  : "Email address is read-only. Account status changes never overwrite Membership Lifecycle status."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form action={profileAction} className="grid gap-4">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="userId" value={profile.id} />

                <div className="flex items-center gap-4">
                  <Avatar
                    {...(profile.avatarFileId ? { src: `/api/files/${profile.avatarFileId}` } : {})}
                    alt={profile.displayName}
                    fallback={profile.displayName.slice(0, 2).toUpperCase()}
                    size="lg"
                  />
                  <div className="flex flex-col gap-1">
                    <p className="text-text-primary font-medium">{profile.displayName}</p>
                    <p className="text-text-muted font-mono text-xs">@{profile.username}</p>
                    {profile.avatarFileId ? (
                      <label className="text-danger mt-1 flex items-center gap-1.5 text-xs">
                        <input type="checkbox" name="removeAvatar" value="true" />
                        {isAr ? "إزالة الصورة الشخصية عند الحفظ" : "Remove avatar on save"}
                      </label>
                    ) : null}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="p-firstName">{isAr ? "الاسم الأول" : "First Name"}</Label>
                    <Input
                      id="p-firstName"
                      name="firstName"
                      defaultValue={profile.firstName ?? ""}
                      maxLength={80}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="p-lastName">{isAr ? "اسم العائلة" : "Last Name"}</Label>
                    <Input
                      id="p-lastName"
                      name="lastName"
                      defaultValue={profile.lastName ?? ""}
                      maxLength={80}
                      className="mt-1"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="p-displayName">
                      {isAr ? "الاسم الظاهر *" : "Display Name *"}
                    </Label>
                    <Input
                      id="p-displayName"
                      name="displayName"
                      defaultValue={profile.displayName}
                      required
                      maxLength={160}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="p-username">{isAr ? "اسم المستخدم *" : "Username *"}</Label>
                    <Input
                      id="p-username"
                      name="username"
                      defaultValue={profile.username}
                      required
                      className="mt-1 font-mono"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="p-email">
                      {isAr ? "البريد الإلكتروني (للقراءة فقط)" : "Email Address (Read-only)"}
                    </Label>
                    <Input
                      id="p-email"
                      value={profile.email ?? "—"}
                      readOnly
                      disabled
                      className="bg-bg-subtle mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="p-phone">{isAr ? "رقم الهاتف" : "Phone"}</Label>
                    <Input
                      id="p-phone"
                      name="phone"
                      defaultValue={profile.phone ?? ""}
                      maxLength={32}
                      className="mt-1"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="p-bio">{isAr ? "نبذة" : "Bio"}</Label>
                  <Textarea
                    id="p-bio"
                    name="bio"
                    defaultValue={profile.bio ?? ""}
                    maxLength={500}
                    rows={3}
                    className="mt-1"
                  />
                </div>

                {!isTargetSuperAdmin && (
                  <div className="border-border bg-bg-subtle/50 space-y-3 rounded-lg border p-3">
                    <p className="text-brand-primary text-xs font-semibold tracking-wide uppercase">
                      {isAr ? "البيانات الأكاديمية للطالب" : "Student Academic Information"}
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="p-academic-id">
                          {isAr ? "الرقم الأكاديمي" : "Academic ID"}
                        </Label>
                        <Input
                          id="p-academic-id"
                          name="academicId"
                          defaultValue={profile.academicId ?? ""}
                          maxLength={64}
                          placeholder="e.g., 202400123"
                          className="mt-1 font-mono"
                        />
                      </div>
                      <div>
                        <Label htmlFor="p-academic-year">
                          {isAr ? "السنة الدراسية" : "Academic Year"}
                        </Label>
                        <select
                          id="p-academic-year"
                          name="academicYear"
                          defaultValue={profile.academicYear ?? ""}
                          className="border-border bg-bg-surface text-text-primary mt-1 h-9 w-full rounded-md border px-2 text-sm"
                        >
                          <option value="">
                            {isAr ? "— اختر السنة الدراسية —" : "— Select Academic Year —"}
                          </option>
                          {ACADEMIC_YEAR_OPTIONS.map((yr) => (
                            <option key={yr.value} value={yr.value}>
                              {isAr ? yr.labelAr : yr.labelEn}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="p-faculty">{isAr ? "الكلية" : "Faculty"}</Label>
                        <select
                          id="p-faculty"
                          name="faculty"
                          value={selectedFaculty}
                          onChange={(e) => {
                            const nextFaculty = e.target.value;
                            setSelectedFaculty(nextFaculty);
                            const nextDepts = getDepartmentsForFaculty(nextFaculty);
                            if (!nextDepts.some((d) => d.value === selectedDepartment)) {
                              setSelectedDepartment("");
                            }
                          }}
                          className="border-border bg-bg-surface text-text-primary mt-1 h-9 w-full rounded-md border px-2 text-sm"
                        >
                          <option value="">
                            {isAr ? "— اختر الكلية —" : "— Select Faculty —"}
                          </option>
                          {FACULTIES_AND_DEPARTMENTS.map((f) => (
                            <option key={f.value} value={f.value}>
                              {isAr ? f.labelAr : f.labelEn}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="p-department">{isAr ? "القسم" : "Department"}</Label>
                        <select
                          id="p-department"
                          name="department"
                          value={selectedDepartment}
                          onChange={(e) => setSelectedDepartment(e.target.value)}
                          disabled={!selectedFaculty}
                          className="border-border bg-bg-surface text-text-primary mt-1 h-9 w-full rounded-md border px-2 text-sm disabled:opacity-60"
                        >
                          <option value="">
                            {!selectedFaculty
                              ? isAr
                                ? "— اختر الكلية أولاً —"
                                : "— Select Faculty First —"
                              : isAr
                                ? "— اختر القسم —"
                                : "— Select Department —"}
                          </option>
                          {availableDepartments.map((d) => (
                            <option key={d.value} value={d.value}>
                              {isAr ? d.labelAr : d.labelEn}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <Label htmlFor="p-status">{isAr ? "حالة الحساب" : "Account Status"}</Label>
                  <select
                    id="p-status"
                    name="status"
                    defaultValue={
                      profile.status === "ACTIVE" ||
                      profile.status === "SUSPENDED" ||
                      profile.status === "FROZEN"
                        ? profile.status
                        : ""
                    }
                    disabled={isSelf}
                    className="border-border-default bg-bg-surface text-text-primary mt-1 flex h-10 w-full rounded-md border px-3 text-sm disabled:opacity-60"
                  >
                    {profile.status === "PENDING_ACTIVATION" || profile.status === "CREATED" ? (
                      <option value="">{profile.status}</option>
                    ) : null}
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                    <option value="FROZEN">FROZEN</option>
                  </select>
                  {isSelf ? (
                    <p className="text-text-muted mt-1 text-xs">
                      {isAr
                        ? "لا يمكنك تعليق أو تجميد حسابك الشخصي."
                        : "You cannot suspend or freeze your own account."}
                    </p>
                  ) : null}
                </div>

                <div className="flex justify-end">
                  <Button type="submit" disabled={profilePending}>
                    {profilePending
                      ? isAr
                        ? "جارٍ الحفظ..."
                        : "Saving..."
                      : isAr
                        ? "حفظ التغييرات"
                        : "Save Profile Changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {isAr ? "ملخص الحساب" : "Account Metadata"}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">
                  {isAr ? "حالة الحساب" : "Account Status"}
                </span>
                <Badge variant={profile.status === "ACTIVE" ? "success" : "warning"}>
                  {profile.status}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">{isAr ? "حالة العضوية" : "Membership"}</span>
                <Badge variant="neutral">{profile.membershipStatus ?? "—"}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">{isAr ? "كود العضو" : "Member Code"}</span>
                <span className="font-mono text-xs">{profile.memberCode ?? "—"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">{isAr ? "آخر نشاط" : "Last Active"}</span>
                <span className="text-xs">
                  {profile.lastActiveAt
                    ? new Date(profile.lastActiveAt).toLocaleString(isAr ? "ar-EG" : "en-US")
                    : isAr
                      ? "لا توجد جلسة"
                      : "Never active"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">{isAr ? "آخر دخول" : "Last Login"}</span>
                <span className="text-xs">
                  {profile.lastLoginAt
                    ? new Date(profile.lastLoginAt).toLocaleString(isAr ? "ar-EG" : "en-US")
                    : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">{isAr ? "تاريخ الإنشاء" : "Created"}</span>
                <span className="text-xs">
                  {new Date(profile.createdAt).toLocaleDateString(isAr ? "ar-EG" : "en-US")}
                </span>
              </div>
              {profile.deactivatedAt ? (
                <div className="flex items-center justify-between">
                  <span className="text-text-secondary">
                    {isAr ? "تاريخ التجميد" : "Deactivated"}
                  </span>
                  <span className="text-danger text-xs">
                    {new Date(profile.deactivatedAt).toLocaleString(isAr ? "ar-EG" : "en-US")}
                  </span>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </TabsContent>

      {/* TAB 2: ROLES & ACCESS */}
      <TabsContent value="roles" className="flex flex-col gap-6">
        {roleState.status !== "idle" && roleState.message ? (
          <Alert variant={roleState.status === "success" ? "success" : "danger"}>
            {roleState.message}
          </Alert>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Functional Role & Committee Assignment */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {isAr ? "تعيين الدور الوظيفي واللجنة" : "Functional Role & Committee Assignment"}
              </CardTitle>
              <CardDescription>
                {isAr
                  ? "اختر أحد الأدوار الوظيفية الخمسة المعتمدة واللجنة المرتبطة."
                  : "Assign one of the five canonical Functional Roles and associated Committee."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form action={roleAction} className="grid gap-3">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="userId" value={profile.id} />

                <div>
                  <Label htmlFor="ra-role">{isAr ? "الدور الوظيفي" : "Functional Role"}</Label>
                  <select
                    id="ra-role"
                    name="functionalRole"
                    value={selectedRoleKey}
                    onChange={(e) => setSelectedRoleKey(e.target.value)}
                    className="border-border-default bg-bg-surface text-text-primary mt-1 flex h-10 w-full rounded-md border px-3 text-sm"
                  >
                    <option value="">{isAr ? "بدون دور وظيفي" : "None (Baseline Student)"}</option>
                    {functionalRoles.map((r) => (
                      <option key={r.id} value={r.key}>
                        {isAr ? r.nameAr : r.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label htmlFor="ra-committee">
                    {isAr ? "اللجنة" : "Committee"}
                    {selectedRoleDef?.requiresCommittee ? " *" : ""}
                  </Label>
                  <select
                    id="ra-committee"
                    name="committeeId"
                    defaultValue={profile.committeeId ?? ""}
                    required={Boolean(selectedRoleDef?.requiresCommittee)}
                    className="border-border-default bg-bg-surface text-text-primary mt-1 flex h-10 w-full rounded-md border px-3 text-sm"
                  >
                    <option value="">{isAr ? "بدون لجنة" : "No Committee"}</option>
                    {authorization.committees.map((c) => (
                      <option key={c.id} value={c.id}>
                        {isAr ? c.nameAr : c.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label htmlFor="ra-reason">{isAr ? "سبب التعديل *" : "Audit Reason *"}</Label>
                  <Input
                    id="ra-reason"
                    name="reason"
                    required
                    minLength={4}
                    placeholder={
                      isAr
                        ? "مثال: تعيين رئيس لجنة البرمجيات للموسم الجديد"
                        : "e.g. Appointed Software Committee Head for new season"
                    }
                    className="mt-1"
                  />
                </div>

                <Button type="submit" size="sm" disabled={rolePending}>
                  {rolePending
                    ? isAr
                      ? "جارٍ الحفظ..."
                      : "Updating..."
                    : isAr
                      ? "تحديث الدور الوظيفي"
                      : "Update Functional Role"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* System Role Control */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {isAr ? "دور النظام (System Role)" : "System Role Governance"}
              </CardTitle>
              <CardDescription>
                {isAr
                  ? "تغيير دور النظام محصور على SUPER_ADMIN مع تسجيل سبب إلزامي."
                  : "System Role elevation or demotion requires SUPER_ADMIN authority and an audit reason."}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Badge variant={isTargetSuperAdmin ? "accent" : "neutral"}>
                  {isTargetSuperAdmin ? (
                    <ShieldCheck className="me-1 h-3 w-3" aria-hidden="true" />
                  ) : null}
                  {profile.systemRole}
                </Badge>
              </div>
              {isActorSuperAdmin ? (
                <ChangeSystemRoleForm
                  locale={locale}
                  targetUserId={profile.id}
                  currentSystemRole={profile.systemRole}
                />
              ) : (
                <p className="text-text-muted text-xs">
                  {isAr
                    ? "فقط SUPER_ADMIN يمكنه تعديل دور النظام."
                    : "Only SUPER_ADMIN can modify System Roles."}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* External Permission Overrides */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">
                {isAr
                  ? "استثناءات الصلاحيات الفردية (GRANT / DENY)"
                  : "External Permission Overrides"}
              </CardTitle>
              <CardDescription>
                {isAr
                  ? "تُطبَّق قواعد DENY بأولوية أعلى من أي GRANT."
                  : "Explicit DENY overrides always take precedence over GRANT overrides and role permissions."}
              </CardDescription>
            </div>
            {isActorSuperAdmin && !isTargetSuperAdmin ? (
              <AddExternalOverrideDialog
                locale={locale}
                userId={profile.id}
                permissions={authorization.overrideablePermissions}
                committees={authorization.committees}
                defaultCommitteeId={profile.committeeId}
              />
            ) : null}
          </CardHeader>
          <CardContent>
            {authorization.activeOverrides.length === 0 ? (
              <p className="text-text-secondary text-sm">
                {isAr
                  ? "لا توجد استثناءات نشطة."
                  : "No active external overrides for this account."}
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {authorization.activeOverrides.map((ov) => (
                  <div
                    key={ov.id}
                    className="border-border-default bg-bg-subtle flex flex-wrap items-center justify-between gap-3 rounded-md border p-3 text-sm"
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <Badge variant={ov.effect === "GRANT" ? "success" : "danger"}>
                          {ov.effect}
                        </Badge>
                        <span className="font-mono text-xs font-semibold">{ov.permissionKey}</span>
                        <Badge variant="neutral">{ov.scope}</Badge>
                      </div>
                      <p className="text-text-secondary text-xs">{ov.reason}</p>
                    </div>
                    {isActorSuperAdmin ? (
                      <RevokeOverrideButton
                        locale={locale}
                        overrideId={ov.id}
                        userId={profile.id}
                      />
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Effective Permissions Trace */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {isAr ? "تتبع الصلاحيات الفعلية" : "Effective Permissions Trace"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="max-h-[440px] overflow-x-auto overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 z-10">
                  <tr className="border-border-subtle bg-surface-secondary text-text-secondary border-y text-start">
                    <th className="px-3 py-2 text-start">{isAr ? "الصلاحية" : "Permission"}</th>
                    <th className="px-3 py-2 text-start">{isAr ? "الحالة" : "Effective"}</th>
                    <th className="px-3 py-2 text-start">{isAr ? "النطاق" : "Scope"}</th>
                    <th className="px-3 py-2 text-start">{isAr ? "المصدر" : "Source"}</th>
                  </tr>
                </thead>
                <tbody className="divide-border-subtle divide-y">
                  {authorization.trace.map((entry) => (
                    <tr key={entry.key}>
                      <td className="px-3 py-2 font-mono">{entry.key}</td>
                      <td className="px-3 py-2">
                        <Badge variant={entry.allowed ? "success" : "neutral"}>
                          {entry.allowed ? "GRANTED" : "DENIED"}
                        </Badge>
                      </td>
                      <td className="px-3 py-2">{entry.effectiveScope ?? "—"}</td>
                      <td className="text-text-secondary px-3 py-2">
                        {entry.source ?? "—"}
                        {entry.blockedBy !== "NONE" ? ` (${entry.blockedBy})` : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      {/* TAB 3: SECURITY */}
      <TabsContent value="security" className="flex flex-col gap-6">
        {/* Password Recovery & Force Reset */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {isAr ? "استعادة كلمة المرور وسياسة الأمان" : "Password Recovery & Security Policy"}
            </CardTitle>
            <CardDescription>
              {isAr
                ? "توليد رابط استعادة لمرة واحدة صالح لمدة 30 دقيقة (بدون إرسال بريد إلكتروني)."
                : "Generate a single-use 30-minute recovery link to deliver securely (no automatic email service)."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {resetState.status !== "idle" && resetState.message ? (
              <Alert variant={resetState.status === "success" ? "success" : "danger"}>
                <div className="flex flex-col gap-2">
                  <p>{resetState.message}</p>
                  {fullResetUrl ? (
                    <div className="flex items-center gap-2">
                      <Input readOnly value={fullResetUrl} className="font-mono text-xs" />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => copyResetUrl(fullResetUrl)}
                      >
                        {copiedReset ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>
                  ) : null}
                </div>
              </Alert>
            ) : null}

            {forceState.status !== "idle" && forceState.message ? (
              <Alert variant={forceState.status === "success" ? "success" : "danger"}>
                {forceState.message}
              </Alert>
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
              <form action={resetAction}>
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="userId" value={profile.id} />
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  disabled={resetPending || profile.status !== "ACTIVE"}
                >
                  <KeyRound className="me-1.5 h-4 w-4" aria-hidden="true" />
                  {isAr ? "توليد رابط استعادة كلمة المرور" : "Generate Recovery Link"}
                </Button>
              </form>

              <form action={forceAction}>
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="userId" value={profile.id} />
                <input
                  type="hidden"
                  name="mustChangePassword"
                  value={security.mustChangePassword ? "false" : "true"}
                />
                <Button type="submit" size="sm" variant="outline" disabled={forcePending}>
                  <RefreshCw className="me-1.5 h-4 w-4" aria-hidden="true" />
                  {security.mustChangePassword
                    ? isAr
                      ? "إلغاء إجبار تغيير كلمة المرور"
                      : "Clear Force Password Reset"
                    : isAr
                      ? "إجبار تغيير كلمة المرور"
                      : "Force Password Reset"}
                </Button>
              </form>
            </div>

            <div className="border-border-subtle bg-bg-subtle grid gap-2 rounded-md border p-3 text-xs">
              <div className="flex justify-between">
                <span className="text-text-secondary">
                  {isAr ? "إجبار التغيير عند الدخول:" : "Force Password Reset:"}
                </span>
                <Badge variant={security.mustChangePassword ? "warning" : "neutral"}>
                  {security.mustChangePassword ? "REQUIRED" : "OFF"}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">
                  {isAr ? "محاولات الدخول الفاشلة:" : "Failed Login Attempts:"}
                </span>
                <span className="font-mono">{security.failedLoginAttempts}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">
                  {isAr ? "قفل الحساب حتى:" : "Locked Until:"}
                </span>
                <span>
                  {security.lockedUntil
                    ? new Date(security.lockedUntil).toLocaleString(isAr ? "ar-EG" : "en-US")
                    : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">
                  {isAr ? "آخر تغيير لكلمة المرور:" : "Password Changed At:"}
                </span>
                <span>
                  {security.passwordChangedAt
                    ? new Date(security.passwordChangedAt).toLocaleString(isAr ? "ar-EG" : "en-US")
                    : "—"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Active Sessions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">
                {isAr
                  ? `الجلسات النشطة (${security.activeSessions.length})`
                  : `Active Sessions (${security.activeSessions.length})`}
              </CardTitle>
              <CardDescription>
                {isAr
                  ? "إنهاء جلسة واحدة أو جميع الجلسات النشطة لهذا الحساب فوراً."
                  : "Revoke an individual session or terminate all active sessions immediately."}
              </CardDescription>
            </div>
            {security.activeSessions.length > 0 ? (
              <form action={sessionAction}>
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="userId" value={profile.id} />
                <input type="hidden" name="sessionId" value="ALL" />
                <Button type="submit" size="sm" variant="outline" disabled={sessionPending}>
                  {isAr ? "إنهاء جميع الجلسات" : "Revoke All Sessions"}
                </Button>
              </form>
            ) : null}
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {sessionState.status !== "idle" && sessionState.message ? (
              <Alert variant={sessionState.status === "success" ? "success" : "danger"}>
                {sessionState.message}
              </Alert>
            ) : null}

            {security.activeSessions.length === 0 ? (
              <p className="text-text-secondary text-sm">
                {isAr ? "لا توجد جلسات نشطة حالياً." : "No active sessions right now."}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-border-subtle bg-bg-subtle text-text-secondary border-y text-start">
                      <th className="px-3 py-2 text-start">
                        {isAr ? "المتصفح / النظام" : "Client"}
                      </th>
                      <th className="px-3 py-2 text-start">IP</th>
                      <th className="px-3 py-2 text-start">{isAr ? "آخر نشاط" : "Last Active"}</th>
                      <th className="px-3 py-2 text-start">{isAr ? "تنتهي" : "Expires"}</th>
                      <th className="px-3 py-2 text-end">{isAr ? "إجراء" : "Action"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-border-subtle divide-y">
                    {security.activeSessions.map((s) => (
                      <tr key={s.id}>
                        <td className="px-3 py-2">
                          {s.parsedUa.summary ?? (
                            <span className="text-text-muted">
                              {isAr ? "غير متاح" : "Unavailable"}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 font-mono">{s.ipAddress ?? "—"}</td>
                        <td className="px-3 py-2">
                          {new Date(s.lastSeenAt).toLocaleString(isAr ? "ar-EG" : "en-US")}
                        </td>
                        <td className="px-3 py-2">
                          {new Date(s.expiresAt).toLocaleString(isAr ? "ar-EG" : "en-US")}
                        </td>
                        <td className="px-3 py-2 text-end">
                          <form action={sessionAction} className="inline">
                            <input type="hidden" name="locale" value={locale} />
                            <input type="hidden" name="userId" value={profile.id} />
                            <input type="hidden" name="sessionId" value={s.id} />
                            <Button
                              type="submit"
                              size="sm"
                              variant="ghost"
                              disabled={sessionPending}
                            >
                              {isAr ? "إنهاء" : "Revoke"}
                            </Button>
                          </form>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* TAB 4: ACTIVITY & AUDIT */}
      <TabsContent value="activity">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {isAr ? "سجل النشاط والتدقيق" : "User Activity & Audit Timeline"}
            </CardTitle>
            <CardDescription>
              {isAr
                ? "آخر 50 حدثاً مسجلاً لهذا المستخدم (قراءة فقط)."
                : "Latest 50 immutable audit log entries involving this account (read-only)."}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="max-h-[440px] overflow-x-auto overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 z-10">
                  <tr className="border-border-subtle bg-surface-secondary text-text-secondary border-y text-start">
                    <th className="px-3 py-2 text-start">{isAr ? "الحدث" : "Action"}</th>
                    <th className="px-3 py-2 text-start">{isAr ? "النتيجة" : "Result"}</th>
                    <th className="px-3 py-2 text-start">{isAr ? "المنفذ" : "Actor"}</th>
                    <th className="px-3 py-2 text-start">IP</th>
                    <th className="px-3 py-2 text-start">{isAr ? "الوقت" : "Timestamp"}</th>
                  </tr>
                </thead>
                <tbody className="divide-border-subtle divide-y">
                  {auditTrail.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-text-secondary px-4 py-8 text-center">
                        {isAr ? "لا توجد أحداث تدقيق مسجلة." : "No audit events recorded."}
                      </td>
                    </tr>
                  ) : (
                    auditTrail.map((row) => (
                      <tr key={row.id}>
                        <td className="px-3 py-2 font-mono">{row.action}</td>
                        <td className="px-3 py-2">
                          <Badge variant={row.result === "SUCCESS" ? "success" : "danger"}>
                            {row.result}
                          </Badge>
                        </td>
                        <td className="px-3 py-2">{row.actorDisplayName ?? "System"}</td>
                        <td className="px-3 py-2 font-mono">{row.ipAddress ?? "—"}</td>
                        <td className="px-3 py-2">
                          {new Date(row.createdAt).toLocaleString(isAr ? "ar-EG" : "en-US")}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
