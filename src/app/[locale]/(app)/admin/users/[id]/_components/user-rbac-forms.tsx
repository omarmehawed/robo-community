"use client";

import { Plus, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";
import { FormDialog, FormDialogFooter, useFormDialogSuccess } from "@/components/shared";
import { Alert, Button, Label, Textarea } from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  changeUserSystemRoleAction,
  createExternalPermissionOverrideAction,
  revokeExternalPermissionOverrideAction,
  type AdminActionState,
} from "@/modules/admin";
import type { CatalogPermissionSummary } from "@/modules/admin-server";
import type { PermissionScopeValue, SystemRoleValue } from "@/modules/rbac";

const initialState: AdminActionState = { status: "idle" };

function AddExternalOverrideForm({
  locale,
  userId,
  permissions,
  committees,
  defaultCommitteeId,
  onCancel,
  onSuccess,
}: {
  locale: Locale;
  userId: string;
  permissions: CatalogPermissionSummary[];
  committees: { id: string; code: string; nameEn: string; nameAr: string }[];
  defaultCommitteeId: string | null;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const isAr = locale === "ar";
  const [selectedPermissionId, setSelectedPermissionId] = useState<string>(
    permissions[0]?.id ?? "",
  );
  const selectedPermission =
    permissions.find((p) => p.id === selectedPermissionId) ?? permissions[0] ?? null;

  const [scope, setScope] = useState<PermissionScopeValue>(
    selectedPermission?.allowedScopes[0] ?? "COMMITTEE",
  );
  const [effect, setEffect] = useState<"GRANT" | "DENY">("GRANT");
  const [state, formAction, pending] = useActionState(
    createExternalPermissionOverrideAction,
    initialState,
  );

  useFormDialogSuccess(state.status, onSuccess);

  const handlePermissionChange = (permId: string) => {
    setSelectedPermissionId(permId);
    const found = permissions.find((p) => p.id === permId);
    if (found && !found.allowedScopes.includes(scope)) {
      setScope(found.allowedScopes[0] ?? "COMMITTEE");
    }
  };

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="userId" value={userId} />

      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor="override-permission" required>
          {isAr ? "الصلاحية" : "Permission"}
        </Label>
        <select
          id="override-permission"
          name="permissionId"
          value={selectedPermissionId}
          onChange={(e) => handlePermissionChange(e.target.value)}
          required
          className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
        >
          {permissions.map((p) => (
            <option key={p.id} value={p.id}>
              {p.key} — {isAr ? p.nameAr : p.nameEn}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="override-effect" required>
            {isAr ? "التأثير (Effect)" : "Effect"}
          </Label>
          <select
            id="override-effect"
            name="effect"
            value={effect}
            onChange={(e) => setEffect(e.target.value === "DENY" ? "DENY" : "GRANT")}
            required
            className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
          >
            <option value="GRANT">{isAr ? "GRANT (منح)" : "GRANT (Allow)"}</option>
            <option value="DENY">{isAr ? "DENY (منع صريح)" : "DENY (Explicit Block)"}</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="override-scope" required>
            {isAr ? "النطاق (Scope)" : "Scope"}
          </Label>
          <select
            id="override-scope"
            name="scope"
            value={scope}
            onChange={(e) => setScope(e.target.value as PermissionScopeValue)}
            required
            className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
          >
            {(selectedPermission?.allowedScopes ?? ["COMMITTEE", "GLOBAL", "OWN"]).map((sc) => (
              <option key={sc} value={sc}>
                {sc}
              </option>
            ))}
          </select>
        </div>
      </div>

      {scope === "COMMITTEE" ? (
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="override-committee" required>
            {isAr ? "اللجنة المستهدفة" : "Target Committee"}
          </Label>
          <select
            id="override-committee"
            name="committeeId"
            required
            defaultValue={defaultCommitteeId ?? committees[0]?.id ?? ""}
            className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
          >
            {committees.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {isAr ? c.nameAr : c.nameEn}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor="override-reason" required>
          {isAr ? "السبب الإداري" : "Administrative Reason"}
        </Label>
        <Textarea
          id="override-reason"
          name="reason"
          required
          minLength={3}
          rows={3}
          placeholder={
            isAr
              ? "اكتب سبب منح أو منع هذا الاستثناء..."
              : "Explain why this user-specific override is being assigned..."
          }
        />
      </div>

      <FormDialogFooter
        locale={locale}
        onCancel={onCancel}
        submitLabel={isAr ? "حفظ الاستثناء" : "Save Override"}
        pendingLabel={isAr ? "جارٍ الحفظ..." : "Saving..."}
        pending={pending}
      />
    </form>
  );
}

export function AddExternalOverrideDialog({
  locale,
  userId,
  permissions,
  committees,
  defaultCommitteeId,
}: {
  locale: Locale;
  userId: string;
  permissions: CatalogPermissionSummary[];
  committees: { id: string; code: string; nameEn: string; nameAr: string }[];
  defaultCommitteeId: string | null;
}) {
  const isAr = locale === "ar";
  return (
    <FormDialog
      locale={locale}
      size="lg"
      triggerLabel={isAr ? "إضافة استثناء" : "Add Override"}
      triggerVariant="primary"
      triggerIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
      title={isAr ? "إضافة استثناء صلاحية فردي" : "Add External Permission Override"}
      description={
        isAr
          ? "منح أو حجب صلاحية محددة لهذا المستخدم فقط دون التأثير على بقية أصحاب نفس الدور الوظيفي."
          : "Grant or explicitly deny a single permission for this user only without modifying their Functional Role."
      }
      successMessage={isAr ? "تم حفظ الاستثناء الفردي." : "External Permission override saved."}
    >
      {({ close, onSuccess }) => (
        <AddExternalOverrideForm
          locale={locale}
          userId={userId}
          permissions={permissions}
          committees={committees}
          defaultCommitteeId={defaultCommitteeId}
          onCancel={close}
          onSuccess={() => onSuccess()}
        />
      )}
    </FormDialog>
  );
}

export function RevokeOverrideButton({
  locale,
  overrideId,
  userId,
}: {
  locale: Locale;
  overrideId: string;
  userId: string;
}) {
  const isAr = locale === "ar";
  const [state, formAction, pending] = useActionState(
    revokeExternalPermissionOverrideAction,
    initialState,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="overrideId" value={overrideId} />
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="reason" value="Revoked via Admin Users UI" />
      <Button type="submit" size="sm" variant="outline" loading={pending}>
        <Trash2 className="me-1 h-3.5 w-3.5" aria-hidden="true" />
        {isAr ? "إلغاء" : "Revoke"}
      </Button>
      {state.status === "error" && state.message ? (
        <span className="text-danger text-xs">{state.message}</span>
      ) : null}
    </form>
  );
}

export function ChangeSystemRoleForm({
  locale,
  targetUserId,
  currentSystemRole,
}: {
  locale: Locale;
  targetUserId: string;
  currentSystemRole: SystemRoleValue;
}) {
  const isAr = locale === "ar";
  const [state, formAction, pending] = useActionState(changeUserSystemRoleAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="targetUserId" value={targetUserId} />

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor="sys-role-select">{isAr ? "دور النظام" : "System Role"}</Label>
        <select
          id="sys-role-select"
          name="newSystemRole"
          defaultValue={currentSystemRole}
          className="border-input bg-background text-foreground focus:border-brand-accent h-10 w-full rounded-md border px-3 text-sm focus:outline-none"
        >
          <option value="STUDENT">STUDENT</option>
          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
        </select>
      </div>

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor="sys-role-reason">{isAr ? "السبب (اختياري)" : "Reason (optional)"}</Label>
        <Textarea
          id="sys-role-reason"
          name="reason"
          rows={2}
          placeholder={isAr ? "سبب التغيير..." : "Reason for role change..."}
        />
      </div>

      {state.status === "error" && state.message ? (
        <Alert variant="danger">{state.message}</Alert>
      ) : null}
      {state.status === "success" ? (
        <Alert variant="success">{isAr ? "تم تحديث دور النظام." : "System Role updated."}</Alert>
      ) : null}

      <Button type="submit" size="sm" variant="outline" loading={pending}>
        {isAr ? "تحديث دور النظام" : "Update System Role"}
      </Button>
    </form>
  );
}
