"use client";

import { Pencil, Shield } from "lucide-react";
import { useActionState, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Label,
  Textarea,
} from "@/components/ui";
import { type Locale } from "@/i18n";
import { updateFunctionalRoleMetadataAction, type AdminUserActionState } from "@/modules/admin";
import { type FunctionalRoleSummary } from "@/modules/admin-server";

const INITIAL_STATE: AdminUserActionState = { status: "idle" };

function EditRoleDescriptionDialog({
  locale,
  role,
}: {
  locale: Locale;
  role: FunctionalRoleSummary;
}) {
  const isAr = locale === "ar";
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    updateFunctionalRoleMetadataAction,
    INITIAL_STATE,
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Pencil className="me-1 h-3.5 w-3.5" aria-hidden="true" />
          {isAr ? "تعديل الوصف" : "Edit Description"}
        </Button>
      </DialogTrigger>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>
            {isAr ? `تعديل وصف الدور: ${role.nameAr}` : `Edit Role Description: ${role.nameEn}`}
          </DialogTitle>
          <DialogDescription>
            {isAr
              ? "الأدوار الوظيفية الخمسة قياسية ومحمية ولا يمكن حذفها. يمكنك تحديث الوصف الثنائي اللغة هنا."
              : "The five Functional Roles are canonical system roles and cannot be deleted. Update their bilingual EN/AR descriptions below."}
          </DialogDescription>
        </DialogHeader>

        {state.status !== "idle" && state.message ? (
          <Alert variant={state.status === "success" ? "success" : "danger"}>{state.message}</Alert>
        ) : null}

        <form action={formAction} className="grid gap-3">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="functionalRoleId" value={role.id} />

          <div>
            <Label htmlFor={`desc-en-${role.id}`}>
              {isAr ? "الوصف بالإنجليزية *" : "English Description *"}
            </Label>
            <Textarea
              id={`desc-en-${role.id}`}
              name="descriptionEn"
              defaultValue={role.descriptionEn}
              required
              minLength={4}
              maxLength={500}
              rows={3}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor={`desc-ar-${role.id}`}>
              {isAr ? "الوصف بالعربية *" : "Arabic Description *"}
            </Label>
            <Textarea
              id={`desc-ar-${role.id}`}
              name="descriptionAr"
              defaultValue={role.descriptionAr}
              required
              minLength={4}
              maxLength={500}
              rows={3}
              dir="rtl"
              className="mt-1"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {isAr ? "إغلاق" : "Close"}
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? (isAr ? "جارٍ الحفظ..." : "Saving...") : isAr ? "حفظ" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RoleDirectoryCard({
  locale,
  functionalRoles,
}: {
  locale: Locale;
  functionalRoles: FunctionalRoleSummary[];
}) {
  const isAr = locale === "ar";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Shield className="text-brand-accent h-4 w-4" aria-hidden="true" />
          {isAr
            ? "دليل الأدوار الوظيفية القياسية (5 أدوار)"
            : "Canonical Functional Roles Directory (5 Roles)"}
        </CardTitle>
        <CardDescription>
          {isAr
            ? "تُحفظ الأدوار الوظيفية الخمسة القياسية لضمان اتساق هيكل الحوكمة؛ ويمكن تعديل أوصافها وصلاحياتها ونطاقاتها ديناميكياً."
            : "ROBO preserves five canonical Functional Roles for governance integrity. Descriptions, permissions, and scopes are dynamically managed."}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-border-subtle bg-bg-subtle text-text-secondary border-y text-start text-xs">
                <th className="px-4 py-2.5 text-start">{isAr ? "الدور" : "Role"}</th>
                <th className="px-4 py-2.5 text-start">{isAr ? "النوع" : "Scope Type"}</th>
                <th className="px-4 py-2.5 text-start">{isAr ? "الوصف" : "Description"}</th>
                <th className="px-4 py-2.5 text-center">{isAr ? "المستخدمون" : "Users"}</th>
                <th className="px-4 py-2.5 text-center">{isAr ? "الصلاحيات" : "Permissions"}</th>
                <th className="px-4 py-2.5 text-start">{isAr ? "آخر تحديث" : "Updated"}</th>
                <th className="px-4 py-2.5 text-end">{isAr ? "إجراءات" : "Actions"}</th>
              </tr>
            </thead>
            <tbody className="divide-border-subtle divide-y">
              {functionalRoles.map((role) => (
                <tr key={role.id} className="hover:bg-bg-subtle/60">
                  <td className="px-4 py-3">
                    <p className="text-text-primary font-medium">
                      {isAr ? role.nameAr : role.nameEn}
                    </p>
                    <p className="text-text-muted font-mono text-xs">{role.key}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      <Badge variant="neutral">{isAr ? "دور نظام قياسي" : "Canonical"}</Badge>
                      {role.requiresCommittee ? (
                        <Badge variant="info">{isAr ? "مرتبط بلجنة" : "Committee-Scoped"}</Badge>
                      ) : (
                        <Badge variant="accent">{isAr ? "مجلس الإدارة" : "Board-Level"}</Badge>
                      )}
                    </div>
                  </td>
                  <td className="text-text-secondary max-w-md px-4 py-3 text-xs">
                    {isAr ? role.descriptionAr : role.descriptionEn}
                  </td>
                  <td className="px-4 py-3 text-center font-mono font-medium">
                    {role.assignedUserCount}
                  </td>
                  <td className="px-4 py-3 text-center font-mono font-medium">
                    {role.permissions.length}
                  </td>
                  <td className="text-text-secondary px-4 py-3 text-xs">
                    {new Date(role.updatedAt).toLocaleDateString(isAr ? "ar-EG" : "en-US")}
                  </td>
                  <td className="px-4 py-3 text-end">
                    <EditRoleDescriptionDialog locale={locale} role={role} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
