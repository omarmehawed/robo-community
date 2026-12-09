"use client";

import { Check, Copy, Eye, EyeOff, KeyRound, Sparkles, UserPlus } from "lucide-react";
import { useActionState, useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  Label,
} from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  ACADEMIC_YEAR_OPTIONS,
  createAdminUserAction,
  FACULTIES_AND_DEPARTMENTS,
  getDepartmentsForFaculty,
  type AdminUserActionState,
} from "@/modules/admin";
import { type FunctionalRoleValue } from "@/modules/rbac";

const INITIAL_STATE: AdminUserActionState = { status: "idle" };

function generateSimpleInitialPassword(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String((arr[0]! % 3) + 1);
}

interface DialogProps {
  locale: Locale;
  isActorSuperAdmin: boolean;
  committees: Array<{ id: string; code: string; nameEn: string; nameAr: string }>;
  functionalRoles: Array<{
    id: string;
    key: FunctionalRoleValue;
    nameEn: string;
    nameAr: string;
    requiresCommittee: boolean;
  }>;
}

export function CreateUserDialog({
  locale,
  isActorSuperAdmin,
  committees,
  functionalRoles,
}: DialogProps) {
  const isAr = locale === "ar";
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState(() => generateSimpleInitialPassword());
  const [showPassword, setShowPassword] = useState(true);
  const [copiedPwd, setCopiedPwd] = useState(false);
  const [selectedRole, setSelectedRole] = useState("");
  const [systemRole, setSystemRole] = useState<"STUDENT" | "SUPER_ADMIN">("STUDENT");
  const [selectedFaculty, setSelectedFaculty] = useState<string>("");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("");

  const [state, formAction, pending] = useActionState(createAdminUserAction, INITIAL_STATE);

  const selectedRoleDef = functionalRoles.find((r) => r.key === selectedRole);
  const availableDepartments = getDepartmentsForFaculty(selectedFaculty);

  async function handleCopyPassword() {
    if (!password) return;
    await navigator.clipboard.writeText(password);
    setCopiedPwd(true);
    setTimeout(() => setCopiedPwd(false), 2000);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus className="me-1.5 h-4 w-4" aria-hidden="true" />
          {isAr ? "إنشاء مستخدم" : "Create User"}
        </Button>
      </DialogTrigger>
      <DialogContent size="lg" className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isAr ? "إنشاء حساب مستخدم جديد" : "Create New User Account"}</DialogTitle>
          <DialogDescription>
            {isAr
              ? "يحصل المستخدم الجديد على كلمة مرور أولية (رقم من 1 إلى 3) ويُطلب منه تغييرها وربط تيليجرام عند أول دخول."
              : "New accounts receive a 1–3 initial password and must change it + connect Telegram on first login."}
          </DialogDescription>
        </DialogHeader>

        {state.status === "error" && state.message ? (
          <Alert variant="danger">{state.message}</Alert>
        ) : null}

        {state.status === "success" && state.message ? (
          <Alert variant="success">{state.message}</Alert>
        ) : null}

        <form action={formAction} className="grid gap-4">
          <input type="hidden" name="locale" value={locale} />

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="cu-firstName">{isAr ? "الاسم الأول *" : "First Name *"}</Label>
              <Input id="cu-firstName" name="firstName" required maxLength={80} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="cu-lastName">{isAr ? "اسم العائلة *" : "Last Name *"}</Label>
              <Input id="cu-lastName" name="lastName" required maxLength={80} className="mt-1" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="cu-username">{isAr ? "اسم المستخدم *" : "Username *"}</Label>
              <Input
                id="cu-username"
                name="username"
                required
                placeholder="e.g. ahmed.hassan"
                className="mt-1 font-mono"
              />
            </div>
            <div>
              <Label htmlFor="cu-email">{isAr ? "البريد الإلكتروني" : "Email Address"}</Label>
              <Input
                id="cu-email"
                name="email"
                type="email"
                placeholder="member@robo.org"
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="cu-displayName">
                {isAr ? "الاسم الظاهر (اختياري)" : "Display Name (optional)"}
              </Label>
              <Input id="cu-displayName" name="displayName" maxLength={160} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="cu-phone">{isAr ? "رقم الهاتف (اختياري)" : "Phone (optional)"}</Label>
              <Input id="cu-phone" name="phone" maxLength={32} className="mt-1" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label htmlFor="cu-systemRole">{isAr ? "نوع الحساب" : "Account Type"}</Label>
              <select
                id="cu-systemRole"
                name="systemRole"
                value={systemRole}
                onChange={(e) =>
                  setSystemRole(e.target.value === "SUPER_ADMIN" ? "SUPER_ADMIN" : "STUDENT")
                }
                className="border-border bg-surface text-text-primary mt-1 flex h-10 w-full rounded-md border px-3 text-sm"
              >
                <option value="STUDENT">{isAr ? "طالب (Student)" : "Student"}</option>
                {isActorSuperAdmin ? (
                  <option value="SUPER_ADMIN">
                    {isAr ? "مسؤول أعلى (Super Admin)" : "Super Admin"}
                  </option>
                ) : null}
              </select>
            </div>
            <div>
              <Label htmlFor="cu-functionalRole">
                {isAr ? "الدور الوظيفي" : "Functional Role"}
              </Label>
              <select
                id="cu-functionalRole"
                name="functionalRole"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="border-border bg-surface text-text-primary mt-1 flex h-10 w-full rounded-md border px-3 text-sm"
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
              <Label htmlFor="cu-committee">
                {isAr ? "اللجنة" : "Committee"}
                {selectedRoleDef?.requiresCommittee ? " *" : ""}
              </Label>
              <select
                id="cu-committee"
                name="committeeId"
                required={Boolean(selectedRoleDef?.requiresCommittee)}
                className="border-border bg-surface text-text-primary mt-1 flex h-10 w-full rounded-md border px-3 text-sm"
              >
                <option value="">{isAr ? "بدون لجنة" : "No Committee"}</option>
                {committees.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isAr ? c.nameAr : c.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Student Academic Fields */}
          {systemRole === "STUDENT" ? (
            <div className="border-border-subtle bg-surface-muted/40 grid gap-3 rounded-lg border p-3.5 sm:grid-cols-2">
              <div>
                <Label htmlFor="cu-academicId">{isAr ? "الرقم الأكاديمي" : "Academic ID"}</Label>
                <Input
                  id="cu-academicId"
                  name="academicId"
                  placeholder="e.g. 20240123"
                  maxLength={64}
                  className="mt-1 font-mono"
                />
              </div>
              <div>
                <Label htmlFor="cu-academicYear">
                  {isAr ? "الفرقة الدراسية" : "Academic Year"}
                </Label>
                <select
                  id="cu-academicYear"
                  name="academicYear"
                  defaultValue=""
                  className="border-border bg-surface text-text-primary mt-1 flex h-10 w-full rounded-md border px-3 text-sm"
                >
                  <option value="">{isAr ? "اختر الفرقة..." : "Select Academic Year..."}</option>
                  {ACADEMIC_YEAR_OPTIONS.map((yr) => (
                    <option key={yr.value} value={yr.value}>
                      {isAr ? yr.labelAr : yr.labelEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="cu-faculty">{isAr ? "الكلية" : "Faculty"}</Label>
                <select
                  id="cu-faculty"
                  name="faculty"
                  value={selectedFaculty}
                  onChange={(e) => {
                    setSelectedFaculty(e.target.value);
                    setSelectedDepartment("");
                  }}
                  className="border-border bg-surface text-text-primary mt-1 flex h-10 w-full rounded-md border px-3 text-sm"
                >
                  <option value="">{isAr ? "اختر الكلية..." : "Select Faculty..."}</option>
                  {FACULTIES_AND_DEPARTMENTS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {isAr ? f.labelAr : f.labelEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="cu-department">{isAr ? "القسم" : "Department"}</Label>
                <select
                  id="cu-department"
                  name="department"
                  value={selectedDepartment}
                  disabled={!selectedFaculty}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                  className="border-border bg-surface text-text-primary mt-1 flex h-10 w-full rounded-md border px-3 text-sm disabled:opacity-60"
                >
                  <option value="">
                    {selectedFaculty
                      ? isAr
                        ? "اختر القسم..."
                        : "Select Department..."
                      : isAr
                        ? "اختر الكلية أولاً"
                        : "Select Faculty first"}
                  </option>
                  {availableDepartments.map((d) => (
                    <option key={d.value} value={d.value}>
                      {isAr ? d.labelAr : d.labelEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : null}

          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="cu-password">
                {isAr ? "كلمة المرور الأولية (1 - 3) *" : "Initial Password (1–3) *"}
              </Label>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setPassword(generateSimpleInitialPassword());
                  setShowPassword(true);
                }}
              >
                <Sparkles className="me-1 h-3.5 w-3.5" aria-hidden="true" />
                {isAr ? "توليد رقم (1-3)" : "Generate (1–3)"}
              </Button>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <div className="relative flex-1">
                <KeyRound
                  className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  aria-hidden="true"
                />
                <Input
                  id="cu-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="ps-9 font-mono"
                  placeholder="1, 2, or 3"
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-label="Toggle password visibility"
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-label="Copy password"
                onClick={handleCopyPassword}
                disabled={!password}
              >
                {copiedPwd ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          <label className="text-text-primary flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="mustChangePassword"
              value="true"
              defaultChecked
              className="border-border h-4 w-4 rounded"
            />
            {isAr
              ? "إلزام تغيير كلمة المرور وربط تيليجرام عند أول دخول"
              : "Require password change & Telegram link on next login"}
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {isAr ? "إغلاق" : "Close"}
            </Button>
            <Button type="submit" disabled={pending}>
              {pending
                ? isAr
                  ? "جارٍ الإنشاء..."
                  : "Creating..."
                : isAr
                  ? "إنشاء الحساب"
                  : "Create Account"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
