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
import { createAdminUserAction, type AdminUserActionState } from "@/modules/admin";
import { type FunctionalRoleValue } from "@/modules/rbac";

const INITIAL_STATE: AdminUserActionState = { status: "idle" };

function generateStrongPassword(length = 16): string {
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  const symbols = "!@#$%^&*-_=+";
  const all = lower + upper + digits + symbols;
  const array = new Uint32Array(length);
  crypto.getRandomValues(array);
  const chars = [
    lower[array[0]! % lower.length]!,
    upper[array[1]! % upper.length]!,
    digits[array[2]! % digits.length]!,
    symbols[array[3]! % symbols.length]!,
  ];
  for (let i = 4; i < length; i++) {
    chars.push(all[array[i]! % all.length]!);
  }
  return chars
    .sort(() => (crypto.getRandomValues(new Uint8Array(1))[0]! % 2 === 0 ? 1 : -1))
    .join("");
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
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [copiedPwd, setCopiedPwd] = useState(false);
  const [selectedRole, setSelectedRole] = useState("");

  const [state, formAction, pending] = useActionState(createAdminUserAction, INITIAL_STATE);

  const selectedRoleDef = functionalRoles.find((r) => r.key === selectedRole);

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
              ? "أنشئ حساباً نشطاً بكلمة مرور قوية وتحديد الأدوار واللجنة مباشرة."
              : "Create an active user account with a strong password and assign system role, functional role, and committee."}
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
              <Label htmlFor="cu-systemRole">{isAr ? "دور النظام" : "System Role"}</Label>
              <select
                id="cu-systemRole"
                name="systemRole"
                defaultValue="STUDENT"
                className="border-border bg-surface text-text-primary mt-1 flex h-10 w-full rounded-md border px-3 text-sm"
              >
                <option value="STUDENT">STUDENT</option>
                {isActorSuperAdmin ? <option value="SUPER_ADMIN">SUPER_ADMIN</option> : null}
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

          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="cu-password">{isAr ? "كلمة المرور *" : "Initial Password *"}</Label>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setPassword(generateStrongPassword());
                  setShowPassword(true);
                }}
              >
                <Sparkles className="me-1 h-3.5 w-3.5" aria-hidden="true" />
                {isAr ? "توليد كلمة مرور قوية" : "Generate Strong Password"}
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
                  minLength={12}
                  className="ps-9 font-mono"
                  placeholder="Min 12 chars, upper, lower, digit, symbol"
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
            {isAr ? "إجبار تغيير كلمة المرور عند الدخول" : "Force password reset on next login"}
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
